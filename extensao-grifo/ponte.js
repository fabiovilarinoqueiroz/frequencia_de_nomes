// Ponte com o programa de estudos. Só age na página que tem o formulário "Lançar erro" e só depois do clique em Enviar.
// Usa os próprios campos do programa, então as regras, a análise e os PDFs continuam sendo os dele.
(() => {
if (window.__ponte) return; window.__ponte = true;
const db = chrome.storage.local, $ = i => document.getElementById(i), dorme = ms => new Promise(f => setTimeout(f, ms));
const ehPrograma = () => ['dlgErro', 'e-img', 'e-txt', 'e-marc', 'e-gab', 'e-chute', 'folha', 'estado'].every($);
async function espera(f, ms) { const fim = Date.now() + ms; for (;;) { const r = f(); if (r) return r; if (Date.now() > fim) return null; await dorme(120); } }
const por = (n, v) => { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); };
const itens = async () => Object.entries(await db.get(null)).filter(([k]) => k.startsWith('q:')).map(([, q]) => q).sort((a, b) => a.criado - b.criado);
async function muda(q, p) {
  Object.assign(q, p);
  if (q.status === 'enviado' && q.contado === 'sim') return db.remove('q:' + q.id);
  await db.set({ ['q:' + q.id]: q });
}
const salvo = () => $('estado').textContent.trim() === 'Tudo salvo';
const nav = v => document.querySelector(`nav [data-v="${v}"]`)?.click();
const br = d => d.split('-').reverse().slice(0, 2).join('/');

/* ---------- erro: formulário "Lançar erro" ---------- */
const analisando = () => [...document.querySelectorAll('[id^="f-"]')].some(n => /^(Guardando|Lendo|Escrevendo)/.test(n.textContent));
// o programa devolve o envio ao formulário quando não salva; sem limpar, o reenvio iria com prints em dobro
function limpaForm() { while ($('e-prev').firstElementChild) $('e-prev').firstElementChild.click(); $('dlgErro').querySelector('form').reset(); }
async function mandaErro(q) {
  const dlg = $('dlgErro');
  if (document.querySelector('dialog[open]')) return { para: 'Feche a janela aberta no programa e envie de novo.' };
  nav('erros');
  if (!await espera(() => $('elista'), 15000)) return { para: 'O programa ainda não carregou os seus registros.' };
  if ($('eb').value) por($('eb'), '');
  const antes = new Set([...document.querySelectorAll('[data-erro]')].map(n => n.dataset.erro));
  document.querySelector('#view [data-lancar]').click();
  if (!await espera(() => dlg.open, 3000)) return { para: 'O programa não abriu o formulário. Confira se está na sua conta.' };
  if ($('e-prev').children.length || $('e-txt').value.trim()) return { para: 'Há um rascunho em Lançar erro. Registre ou apague o rascunho e envie de novo.' };
  const dt = new DataTransfer();
  q.imgs?.forEach((u, i) => dt.items.add(new File([Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0))], `questao-${i + 1}.png`, { type: 'image/png' })));
  if (dt.files.length) { $('e-img').files = dt.files; $('e-img').dispatchEvent(new Event('change', { bubbles: true })); }
  por($('e-txt'), q.texto || ''); por($('e-marc'), q.marcou || ''); por($('e-gab'), q.gab || ''); $('e-chute').checked = q.tipo === 'chute';
  await muda(q, { status: 'enviando', ts: Date.now(), motivo: '' });
  dlg.querySelector('form').requestSubmit();
  const r = await espera(() => {
    if (dlg.open && $('e-aviso').textContent) return 'falhou';
    const n = [...document.querySelectorAll('[data-erro]')].find(x => !antes.has(x.dataset.erro)); if (!n) return null;
    return /^Guardando/.test($('f-' + n.dataset.erro)?.textContent || '') ? null : 'ok';
  }, 45000);
  if (r === 'ok') { await muda(q, { status: 'enviado', imgs: [], motivo: '' }); return { ok: true }; }
  if (r === 'falhou') { const m = $('e-aviso').textContent; limpaForm(); dlg.close(); await muda(q, { status: 'fila', motivo: m }); return { para: m }; }
  await muda(q, { status: 'conferir' }); return { para: 'Não deu para confirmar o último envio.' };
}

/* ---------- questões e acertos do bloco do dia ---------- */
async function mandaContas(L) {
  const G = {}, avisos = [];
  for (const q of L) if (q.status === 'enviado' && q.contado === 'nao') (G[q.data + '|' + q.mat] ??= []).push(q);
  for (const [k, qs] of Object.entries(G)) {
    const [data, mat] = k.split('|'), onde = `${qs.length} de ${mat} em ${br(data)}`;
    const nao = async m => { avisos.push(`${onde}: ${m}`); for (const q of qs) await muda(q, { motivo: m }); };
    nav('dia'); if (!await espera(() => $('resumo') && salvo(), 15000)) { await nao('o programa não terminou de salvar'); continue; }
    const col = $('c-' + data); if (col && col.getAttribute('aria-pressed') !== 'true') col.click();
    const C = col ? [...document.querySelectorAll('article.card[data-id]')].filter(c => c.querySelector('p')?.textContent === mat) : [];
    const card = C.find(c => !c.classList.contains('ok')) || C[0];
    if (!card) { await nao('não há bloco dessa matéria no dia. Adicione um bloco e envie de novo'); continue; }
    const id = card.dataset.id, vq = $('q-' + id).value, va = $('a-' + id).value;
    if (+vq > 0 && va === '') { await nao('o bloco tem questões sem acertos. Informe os acertos e envie de novo'); continue; }
    const certas = qs.filter(q => q.tipo === 'acerto').length;
    if (+vq + qs.length > 999) { await nao('o bloco passou de 999 questões'); continue; }
    for (const q of qs) await muda(q, { contado: 'contando', ts: Date.now(), motivo: '' });
    por($('q-' + id), +vq + qs.length); por($('a-' + id), +va + certas);
    const ok = await espera(salvo, 20000);
    for (const q of qs) await muda(q, { contado: ok ? 'sim' : 'conferir' });
    if (!ok) avisos.push(`${onde}: confira o bloco no programa`);
  }
  return avisos;
}

/* ---------- faixa ---------- */
const host = document.createElement('div'), raiz = host.attachShadow({ mode: 'closed' }), css = new CSSStyleSheet();
css.replaceSync(`:host{all:initial;position:fixed!important;right:16px;bottom:16px;z-index:2147483647}
div.f{font:15px/1.4 "Segoe UI",system-ui,sans-serif;background:#1c1b2e;color:#fff;border-radius:12px;padding:12px 14px;max-width:min(400px,calc(100vw - 32px));display:grid;gap:8px;box-shadow:0 6px 24px #0005}
button{font:inherit;font-weight:600;min-height:40px;padding:4px 14px;border-radius:8px;border:1px solid #fff8;background:transparent;color:#fff;cursor:pointer;margin-right:6px}
button.on{background:#fff;color:#1c1b2e}button:focus-visible{outline:3px solid #b3c0ff;outline-offset:2px}`);
raiz.adoptedStyleSheets = [css]; const caixa = document.createElement('div'); caixa.className = 'f'; caixa.setAttribute('role', 'status'); raiz.append(caixa);
let enviando = false, depois = false, recado = '';
const p = t => { const n = document.createElement('div'); n.textContent = t; return n; };
const b = (t, f, on) => { const n = document.createElement('button'); n.type = 'button'; n.textContent = t; n.className = on ? 'on' : ''; n.onclick = f; return n; };
const mostra = (...n) => { caixa.replaceChildren(...n); if (!host.isConnected) document.body.append(host); };

async function envia() {
  if (enviando) return; enviando = true; recado = '';
  try {
    const E = (await itens()).filter(q => q.status === 'fila'); let n = 0;
    for (const q of E) {
      mostra(p(`Enviando questão ${++n} de ${E.length}. Deixe esta aba aberta.`));
      // uma análise por vez, para não esbarrar no limite de uso do Claude
      await espera(() => !analisando(), 240000);
      const r = await mandaErro(q); if (r.para) { recado = r.para; break; }
    }
    if (n) { mostra(p('Questões salvas. Aguardando a análise do Claude terminar.')); await espera(() => !analisando(), 240000); }
    mostra(p('Somando questões e acertos no dia…'));
    const av = await mandaContas(await itens()); recado = [recado, ...av].filter(Boolean).join('\n') || 'Tudo enviado.';
  } catch (e) { recado = 'O envio parou: ' + (e?.message || e); }
  enviando = false; faixa();
}
async function faixa() {
  if (enviando) return;
  const L = await itens(), velho = q => (q.status === 'enviando' || q.contado === 'contando') && Date.now() - (q.ts || 0) > 60000;
  for (const q of L) if (velho(q)) await muda(q, q.status === 'enviando' ? { status: 'conferir' } : { contado: 'conferir' });
  const duvida = L.filter(q => q.status === 'conferir' || q.contado === 'conferir'), pronto = L.filter(q => q.status === 'fila' || q.status === 'enviado' && q.contado === 'nao');
  if (enviando) return;
  if (depois || !recado && !duvida.length && !pronto.length) return host.remove();
  const n = [];
  if (recado) n.push(...recado.split('\n').map(p));
  if (pronto.length) { const e = pronto.filter(q => q.status === 'fila').length; n.push(p(`Grifo: ${pronto.length} ${pronto.length === 1 ? 'questão' : 'questões'} para registrar${e ? `, ${e} com análise de erro` : ''}.`)); }
  for (const q of duvida.slice(0, 1)) {
    const conta = q.status !== 'conferir';
    n.push(p(conta ? `Confira se o bloco de ${q.mat} de ${br(q.data)} já recebeu uma questão da extensão.` : `Confira se esta questão já está em Erros: "${(q.texto || 'só print').slice(0, 80)}"`));
    const l = document.createElement('div');
    l.append(b('Já está', () => muda(q, conta ? { contado: 'sim' } : { status: 'enviado', imgs: [] }).then(faixa)), b('Não está', () => muda(q, conta ? { contado: 'nao' } : { status: 'fila' }).then(faixa))); n.push(l);
  }
  const l = document.createElement('div');
  if (pronto.length) l.append(b('Enviar', envia, true));
  l.append(b(pronto.length ? 'Depois' : 'Fechar', () => { recado = ''; if (pronto.length || duvida.length) depois = true; faixa(); })); n.push(l);
  mostra(...n);
}
let visto = false;
function vigia() {
  if (!chrome.runtime?.id) { clearInterval(t); host.remove(); return; } // extensão recarregada
  if (!ehPrograma()) return;
  if (!visto) { visto = true; chrome.runtime.sendMessage({ t: 'programa' }).catch(() => {}); chrome.storage.onChanged.addListener(m => { if (Object.entries(m).some(([k, v]) => k.startsWith('q:') && !v.oldValue)) depois = false; faixa(); }); faixa(); }
}
const t = setInterval(vigia, 1500); vigia();
})();
