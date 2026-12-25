// Barra de desenho e registro. Roda só na aba em que a pessoa clicou no ícone.
(() => {
if (window.__grifo) return window.__grifo.alterna();

const MAT = ['Psicologia', 'Português', 'Lógico', 'Contagem'];
const CORES = ['#e11d2a', '#1f3ec9', '#0b8a4a', '#ffd400'];
const NOME = { acerto: 'Acertei', erro: 'Errei', chute: 'Chutei' };
const db = chrome.storage.local;

function h(tag, p = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const k in p) k === 'on' ? Object.entries(p.on).forEach(([e, f]) => n.addEventListener(e, f)) : k in n && k !== 'list' ? n[k] = p[k] : n.setAttribute(k, p[k]);
  n.append(...filhos.filter(f => f != null)); return n;
}
const NS = 'http://www.w3.org/2000/svg', s = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };

const css = new CSSStyleSheet();
css.replaceSync(`
:host{all:initial;position:absolute!important;left:0;top:0;width:0;height:0;z-index:2147483647}
*{box-sizing:border-box;font:14px/1.35 "Segoe UI",system-ui,sans-serif;color:#1c1b2e}
[hidden]{display:none!important}
svg.tela{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none}
.camada{position:fixed;inset:0;touch-action:none;cursor:crosshair}
.camada.borracha{cursor:cell}
.sel{position:fixed;border:2px dashed #1f3ec9;background:#1f3ec91a;pointer-events:none}
.barra,.painel,.aviso{position:fixed;background:#fff;border:1px solid #c9c4c0;border-radius:12px;box-shadow:0 6px 24px #0003}
.barra{left:50%;bottom:16px;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center;padding:6px;width:max-content;max-width:calc(100vw - 16px)}
.alca{cursor:move;padding:8px 4px;color:#77706c;touch-action:none;user-select:none}
.sep{width:1px;height:26px;background:#ddd8d4;margin:0 4px}
button{min-height:36px;padding:4px 10px;border:1px solid transparent;border-radius:8px;background:transparent;font-weight:600;cursor:pointer}
button:hover{background:#efecea}
button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #1f3ec9;outline-offset:1px}
button[aria-pressed=true]{background:#1f3ec9;color:#fff}
button:disabled{opacity:.4;cursor:default}
.cor{width:26px;min-height:26px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #aaa}
.cor[aria-pressed=true]{box-shadow:0 0 0 3px #1c1b2e}
.acerto{border-color:#0b8a4a;color:#07683a}.erro{border-color:#a81f17;color:#a81f17}.chute{border-color:#9a6400;color:#7a4f00}
.dica{box-shadow:0 0 0 3px #ffd400}
input[type=range]{width:70px}
select,input:not([type=range]),textarea{width:100%;min-height:36px;padding:6px 8px;border:1px solid #aaa39e;border-radius:8px;background:#fff}
.barra select{width:auto}
.painel{right:16px;top:16px;width:min(380px,calc(100vw - 32px));max-height:calc(100vh - 110px);overflow:auto;padding:16px;display:grid;gap:12px}
.painel b{font-size:17px;font-weight:700}
.painel label{display:grid;gap:4px;font-weight:600}
.duas{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lin{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between}
.fotos{display:flex;flex-wrap:wrap;gap:8px}.fotos img{max-width:100%;max-height:120px;border:1px solid #ccc;border-radius:6px;display:block}
.cheio{background:#1f3ec9;color:#fff}.cheio:hover{background:#16309f}
.item{border-top:1px solid #ddd8d4;padding-top:8px;display:grid;gap:4px}
.mut{color:#5d5652}
.aviso{left:50%;top:16px;width:max-content;transform:translateX(-50%);padding:10px 16px;background:#1c1b2e;color:#fff;max-width:calc(100vw - 32px)}
`);

const host = document.createElement('div'), raiz = host.attachShadow({ mode: 'closed' });
raiz.adoptedStyleSheets = [css];
const tela = s('svg', { class: 'tela' }), camada = h('div', { className: 'camada', hidden: true }), sel = h('div', { className: 'sel', hidden: true });
const painel = h('div', { className: 'painel', hidden: true, role: 'dialog' }), aviso = h('div', { className: 'aviso', hidden: true, role: 'status' });

/* ---------- desenho ---------- */
let modo = 'mouse', cor = CORES[0], grossura = 4, tracos = [], volta = [], ida = [], atual = null, tipoArea = null, inicioSel = null;
const origem = () => host.getBoundingClientRect(); // a âncora anda com a página
const ponto = e => { const o = origem(); return [Math.round((e.clientX - o.left) * 10) / 10, Math.round((e.clientY - o.top) * 10) / 10]; };
function caminho(p) {
  if (p.length === 1) return `M${p[0]}l.01 0`;
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`;
  return d + `L${p[p.length - 1]}`;
}
const no = t => s('path', { d: caminho(t.p), fill: 'none', stroke: t.cor, 'stroke-width': t.w, 'stroke-opacity': t.marca ? .4 : 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
function muda(novo) { volta.push(tracos); ida = []; tracos = novo; desenha(); }
function desenha() { tela.replaceChildren(...tracos.map(no)); bDesfaz.disabled = !volta.length; bRefaz.disabled = !ida.length; bLimpa.disabled = !tracos.length; }
const desfaz = () => { if (volta.length) { ida.push(tracos); tracos = volta.pop(); desenha(); } };
const refaz = () => { if (ida.length) { volta.push(tracos); tracos = ida.pop(); desenha(); } };
function dist(p, a, b) { // ponto ao segmento
  const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)) : 0;
  return Math.hypot(p[0] - a[0] - k * x, p[1] - a[1] - k * y);
}
const toca = (t, p) => t.p.some((q, i) => dist(p, q, t.p[i + 1] || q) <= t.w / 2 + 8);
function apaga(de, ate) {
  const n = Math.max(1, Math.ceil(Math.hypot(ate[0] - de[0], ate[1] - de[1]) / 5));
  let resta = tracos;
  for (let i = 0; i <= n; i++) { const p = [de[0] + (ate[0] - de[0]) * i / n, de[1] + (ate[1] - de[1]) * i / n]; resta = resta.filter(t => !toca(t, p)); }
  if (resta.length === tracos.length) return;
  if (!atual.mudou) { volta.push(tracos); ida = []; atual.mudou = true; } // um gesto = um desfazer
  tracos = resta; desenha();
}
camada.addEventListener('pointerdown', e => {
  if (e.button || atual || inicioSel) return;
  e.preventDefault(); try { camada.setPointerCapture(e.pointerId); } catch {}
  if (modo === 'area') { inicioSel = [e.clientX, e.clientY]; return; }
  const p = ponto(e);
  if (modo === 'borracha') { atual = { borracha: p }; return apaga(p, p); }
  const marca = modo === 'marca'; atual = { p: [p], cor, marca, w: marca ? grossura * 5 : grossura };
  tela.append(atual.no = no(atual));
});
camada.addEventListener('pointermove', e => {
  if (inicioSel) { const r = retangulo(e); Object.assign(sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); sel.hidden = false; return; }
  if (!atual) return;
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const p = ponto(q);
    if (atual.borracha) { apaga(atual.borracha, p); atual.borracha = p; } else atual.p.push(p);
  }
  if (atual.p) atual.no.setAttribute('d', caminho(atual.p));
});
function solta(e) {
  if (inicioSel) { const r = retangulo(e); inicioSel = null; sel.hidden = true; if (e.type === 'pointerup') r.w > 20 && r.h > 20 ? recorta(r) : diz('Arraste para marcar a questão inteira'); return; }
  const a = atual; atual = null;
  if (a?.p) muda([...tracos, { p: a.p, cor: a.cor, marca: a.marca, w: a.w }]);
}
camada.addEventListener('pointerup', solta); camada.addEventListener('pointercancel', solta);
const retangulo = e => { const x = Math.max(0, Math.min(inicioSel[0], e.clientX)), y = Math.max(0, Math.min(inicioSel[1], e.clientY)); return { x, y, w: Math.min(innerWidth, Math.max(inicioSel[0], e.clientX)) - x, h: Math.min(innerHeight, Math.max(inicioSel[1], e.clientY)) - y }; };

/* ---------- barra ---------- */
const bt = (txt, dica, f, extra = {}) => h('button', { type: 'button', textContent: txt, title: dica, 'aria-label': dica, ...extra, on: { click: f } });
const MODOS = { mouse: bt('Mouse', 'Usar a página normalmente (Esc)', () => troca('mouse')), caneta: bt('Caneta', 'Desenhar (C)', () => troca('caneta')), marca: bt('Grifar', 'Marca-texto (G)', () => troca('marca')), borracha: bt('Borracha', 'Apagar traços (B)', () => troca('borracha')) };
const bCores = CORES.map((c, i) => { const b = bt('', 'Cor: ' + ['vermelho', 'azul', 'verde', 'amarelo'][i], () => { cor = c; if (modo === 'mouse' || modo === 'borracha') troca('caneta'); else pintaBarra(); }, { className: 'cor' }); b.style.background = c; return b; });
const bDesfaz = bt('↶', 'Desfazer (Ctrl+Z)', desfaz), bRefaz = bt('↷', 'Refazer (Ctrl+Shift+Z)', refaz), bLimpa = bt('Limpar', 'Apagar todos os desenhos', () => muda([]));
const fino = h('input', { type: 'range', min: 2, max: 10, value: 4, title: 'Grossura', 'aria-label': 'Grossura', on: { input: e => grossura = +e.target.value } });
const mat = h('select', { title: 'Matéria da questão', 'aria-label': 'Matéria da questão', on: { change: () => { db.set({ materia: mat.value }); mostraDestino(); } } }, ...MAT.map(m => h('option', { textContent: m })));
const REG = { acerto: bt('Acertei', 'Contar um acerto', () => acerto(), { className: 'acerto' }), erro: bt('Errei', 'Marcar a questão e registrar o erro', () => comeca('erro'), { className: 'erro' }), chute: bt('Chutei', 'Acertei no chute: registrar como erro', () => comeca('chute'), { className: 'chute' }) };
const bDest = bt('Hoje', 'Em que dia contar a questão', () => painelAberto === 'destino' ? cancelaDestino() : escolhe());
const bFila = bt('Fila', 'Questões esperando envio', () => painelAberto === 'fila' ? fecha() : rasc ? diz('Guarde ou descarte a questão aberta') : fila());
const alca = h('span', { className: 'alca', textContent: '⠿', title: 'Arraste a barra' });
const barra = h('div', { className: 'barra', role: 'toolbar', 'aria-label': 'Grifo' }, alca, ...Object.values(MODOS), h('span', { className: 'sep' }), ...bCores, fino, bDesfaz, bRefaz, bLimpa, h('span', { className: 'sep' }), mat, bDest, ...Object.values(REG), bFila, bt('×', 'Fechar a barra', () => alterna()));
raiz.append(tela, camada, sel, painel, aviso, barra);

function pintaBarra() {
  for (const k in MODOS) MODOS[k].setAttribute('aria-pressed', k === modo);
  bCores.forEach((b, i) => b.setAttribute('aria-pressed', CORES[i] === cor));
  camada.hidden = modo === 'mouse'; camada.className = 'camada ' + modo;
}
function troca(m) { modo = m; if (m === 'marca' && cor === CORES[0]) cor = CORES[3]; if (m === 'caneta' && cor === CORES[3]) cor = CORES[0]; pintaBarra(); }
alca.addEventListener('pointerdown', e => {
  e.preventDefault(); const r = barra.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; alca.setPointerCapture(e.pointerId);
  const anda = q => Object.assign(barra.style, { transform: 'none', bottom: 'auto', left: Math.max(0, Math.min(innerWidth - r.width, q.clientX - dx)) + 'px', top: Math.max(0, Math.min(innerHeight - r.height, q.clientY - dy)) + 'px' });
  alca.addEventListener('pointermove', anda); alca.addEventListener('lostpointercapture', () => alca.removeEventListener('pointermove', anda), { once: true });
});
let ta; const diz = t => { aviso.textContent = t; aviso.hidden = false; clearTimeout(ta); ta = setTimeout(() => aviso.hidden = true, 5000); };

addEventListener('keydown', e => {
  if (!host.isConnected) return;
  const alvo = e.composedPath()[0], digita = alvo?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo?.tagName);
  if (e.key === 'Escape' && (modo !== 'mouse' || painelAberto)) { if (modo === 'area' && rasc) { troca('mouse'); painel.hidden = false; } else if (modo !== 'mouse') { rasc = null; troca('mouse'); } else if (painelAberto === 'destino') cancelaDestino(); else fecha(); }
  // atalhos de letra só com uma ferramenta ligada, para não atrapalhar os do site
  else if (modo === 'mouse' || digita || e.target === host && painelAberto) return;
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') e.shiftKey ? refaz() : desfaz();
  else if (e.ctrlKey || e.metaKey || e.altKey) return;
  else if (e.key === 'c') troca('caneta'); else if (e.key === 'g') troca('marca'); else if (e.key === 'b') troca('borracha');
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

/* ---------- registro ---------- */
let rasc = null, painelAberto = '';
const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function salva(q) {
  try { await db.set({ ['q:' + q.id]: q }); return true; }
  catch { diz(chrome.runtime?.id ? 'Não consegui guardar a questão' : 'A extensão foi atualizada. Recarregue a página'); return false; }
}
const base = tipo => ({ id: novoId(), tipo, mat: mat.value, data: hoje(), criado: Date.now(), destino: destinoAtual(), status: 'fila', url: location.origin + location.pathname });
async function acerto() { if (!destinoAtual()) return escolhe(acerto); if (await salva(base('acerto'))) { sugere(null); diz(`Acerto de ${mat.value} na fila. Conta em: ${nomeDestino()}`); } }

/* ---------- destino: bloco de hoje, de outro dia ou estudo avulso ---------- */
let plano = {}, escolhas = {};
const br = d => d.split('-').reverse().slice(0, 2).join('/');
const diasDe = m => Object.keys(plano).filter(d => plano[d].includes(m)).sort();
// a escolha vale para a matéria só no dia em que foi feita
const destinoAtual = () => escolhas[hoje() + '|' + mat.value] || (plano[hoje()]?.includes(mat.value) ? hoje() : '');
const nomeDestino = (d = destinoAtual()) => !d ? 'Escolher dia' : d === 'avulso' ? 'Avulso' : d === hoje() ? 'Hoje' : br(d);
function mostraDestino() { bDest.textContent = nomeDestino(); }
let cancelaDestino = () => {};
function escolhe(segue) {
  const aberta = rasc; // questão em edição volta para a tela depois da escolha
  cancelaDestino = () => { fecha(); if (aberta) { rasc = aberta; formulario(); } };
  const m = mat.value, h0 = hoje(), D = diasDe(m), temHoje = D.includes(h0), prox = D.find(d => d >= h0) || D[D.length - 1];
  const usa = async d => { escolhas = { ...Object.fromEntries(Object.entries(escolhas).filter(([k]) => k.startsWith(h0))), [h0 + '|' + m]: d }; await db.set({ escolhas }).catch(() => {}); mostraDestino(); cancelaDestino(); if (segue) segue(); else diz(`${m} conta em: ${nomeDestino()}`); };
  const dia = D.length ? h('select', {}, ...D.map(d => h('option', { value: d, textContent: new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }) + (d === h0 ? ' (hoje)' : ''), selected: d === prox }))) : h('input', { type: 'date', value: h0 });
  abre('destino', h('b', { textContent: temHoje || !D.length ? `Onde contar ${m}?` : `${m} não está no plano de hoje` }),
    D.length ? null : h('p', { className: 'mut', textContent: 'Ainda não li o seu plano. Abra o programa no Claude uma vez, na tela Meu dia, ou informe a data.' }),
    h('label', {}, 'Contar no bloco do dia', dia), bt('Usar este dia', 'Usar este dia', () => dia.value && usa(dia.value), { className: 'cheio' }),
    h('p', { className: 'mut', textContent: 'Ou registre fora do plano, sem ligar a nenhum bloco da matéria.' }), bt('Estudo avulso', 'Estudo avulso', () => usa('avulso')), bt('Cancelar', 'Cancelar', () => cancelaDestino()));
}
function comeca(tipo) { if (rasc) return diz('Guarde ou descarte a questão aberta'); if (!destinoAtual()) return escolhe(() => comeca(tipo)); rasc = null; fecha(); tipoArea = tipo; troca('area'); diz('Arraste sobre a questão, do enunciado ao gabarito. Esc cancela'); }

function visivel(n) { return n.checkVisibility ? n.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true; }
const cruza = (r, a) => r.width > 0 && r.height > 0 && r.left < a.x + a.w && r.right > a.x && r.top + r.height / 2 > a.y && r.top + r.height / 2 < a.y + a.h;
function lerArea(a) {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), faixa = document.createRange();
  let out = '', ant = null, n;
  while ((n = w.nextNode()) && out.length < 12000) {
    const pai = n.parentElement; if (!n.data.trim() || !pai || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION)$/.test(pai.tagName)) continue;
    faixa.selectNodeContents(n); if (![...faixa.getClientRects()].some(r => cruza(r, a)) || !visivel(pai)) continue;
    let bloco = pai; while (bloco.parentElement && getComputedStyle(bloco).display.startsWith('inline')) bloco = bloco.parentElement;
    out += (ant && ant !== bloco ? '\n' : '') + n.data.replace(/\s+/g, ' '); ant = bloco;
  }
  let marcou = '';
  for (const c of document.querySelectorAll('input[type=radio]:checked,[role=radio][aria-checked=true]')) {
    const cx = c.closest('label') || c.labels?.[0] || c.parentElement;
    if (cx && cruza(cx.getBoundingClientRect(), a)) { marcou = Detecta.letra(cx.innerText) || Detecta.letra(c.value); if (marcou) break; }
  }
  return { texto: out.split('\n').map(x => x.trim()).filter(Boolean).join('\n'), marcou };
}
async function recorta(r) {
  const lido = lerArea(r); troca('mouse');
  host.style.setProperty('visibility', 'hidden', 'important'); // o print sai sem os riscos, para não confundir a leitura
  await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
  let x; try { x = await chrome.runtime.sendMessage({ t: 'print', rect: r, largura: innerWidth }); } catch (e) { x = { erro: String(e) }; }
  host.style.removeProperty('visibility');
  if (x?.erro) diz('Sem permissão para o print. Clique de novo no ícone da extensão. O texto foi lido');
  const q = Detecta.questao(lido.texto);
  if (!rasc) rasc = { ...base(tipoArea), imgs: [], texto: '', marcou: '', gab: '' };
  if (x?.img) rasc.imgs.push(x.img);
  rasc.texto = [rasc.texto, lido.texto].filter(Boolean).join('\n');
  rasc.marcou ||= lido.marcou || q.marcou; rasc.gab ||= q.gabarito;
  if (rasc.tipo === 'chute') rasc.marcou ||= rasc.gab;
  formulario();
}
function campo(nome, k, extra = {}) { return h('label', {}, nome, h(extra.linhas ? 'textarea' : 'input', { value: rasc[k], ...(extra.linhas ? { rows: extra.linhas } : {}), placeholder: extra.dica || '', on: { input: e => rasc[k] = e.target.value } })); }
function abre(qual, ...n) { painelAberto = qual; painel.replaceChildren(...n.filter(Boolean)); painel.hidden = false; }
function fecha() { painelAberto = ''; painel.hidden = true; rasc = null; }
function formulario() {
  const chute = rasc.tipo === 'chute';
  abre('form', h('b', { textContent: chute ? 'Acertei no chute' : 'Questão errada' }),
    h('div', { className: 'fotos' }, ...rasc.imgs.map((src, i) => h('button', { type: 'button', title: 'Remover este print', on: { click: () => { rasc.imgs.splice(i, 1); formulario(); } } }, h('img', { src, alt: 'Print ' + (i + 1) }), 'Remover'))),
    rasc.imgs.length < 6 ? bt('Mais um pedaço da questão', 'Adicionar outro print', () => { tipoArea = rasc.tipo; painel.hidden = true; troca('area'); }) : null,
    h('div', { className: 'duas' }, campo('Você marcou', 'marcou', { dica: 'Ex.: B' }), campo('Gabarito', 'gab', { dica: 'Ex.: D' })),
    campo('Texto lido da página', 'texto', { linhas: 6 }),
    h('div', { className: 'lin' }, bt('Descartar', 'Descartar a questão', fecha), bt('Guardar na fila', 'Guardar na fila', guarda, { className: 'cheio' })));
}
async function guarda() {
  if (!rasc.imgs.length && !rasc.texto.trim()) return diz('Falta o print ou o texto da questão');
  // a matéria pode ter mudado com o formulário aberto; o destino acompanha
  const r = rasc; if (!destinoAtual()) return escolhe(() => { rasc = r; guarda(); });
  if (await salva({ ...r, mat: mat.value, destino: destinoAtual() })) { fecha(); sugere(null); diz('Questão na fila. Abra a conversa para enviar'); }
}

/* ---------- fila ---------- */
const itens = async () => Object.entries(await db.get(null)).filter(([k]) => k.startsWith('q:')).map(([, q]) => q).sort((a, b) => a.criado - b.criado);
async function fila() {
  const L = await itens(); rasc = null;
  abre('fila', h('div', { className: 'lin' }, h('b', { textContent: L.length ? `${L.length} na fila` : 'Fila vazia' }), bt('×', 'Fechar', fecha)),
    h('p', { className: 'mut', textContent: 'Na conversa do Meu plano Contagem, clique em "Colocar nesta conversa" e envie a mensagem.' }), bt('Abrir conversa', 'Abrir a conversa do Claude', () => chrome.runtime.sendMessage({ t: 'abre' }), { className: 'cheio' }),
    ...L.map(q => h('div', { className: 'item' }, h('div', {}, `${NOME[q.tipo]} · ${q.mat} · ${br(q.data)} · conta em ${q.destino === 'avulso' ? 'avulso' : q.destino ? br(q.destino) : 'a definir'}`),
      q.lote ? h('div', { className: 'mut', textContent: 'Já colocada em uma mensagem' }) : null, q.texto ? h('div', { className: 'mut', textContent: q.texto.slice(0, 110) }) : null,
      h('div', {}, q.imgs?.length ? bt('Copiar print', 'Copiar para colar na conversa com Ctrl+V', () => copia(q.imgs[0])) : null, bt('Remover', 'Remover da fila', async () => { await db.remove('q:' + q.id); fila(); })))));
}
async function copia(u) {
  try { const b = Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)); await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([b], { type: 'image/png' }) })]); diz('Print copiado. Na conversa, use Ctrl+V'); }
  catch { diz('Esta página não deixa copiar o print'); }
}
async function conta() { const n = (await itens()).length; bFila.textContent = n ? `Fila (${n})` : 'Fila'; }
chrome.storage.onChanged.addListener(m => { if (m.plano) { plano = m.plano.newValue || {}; mostraDestino(); } if (m.escolhas) { escolhas = m.escolhas.newValue || {}; mostraDestino(); } conta(); if (painelAberto === 'fila') fila(); });

/* ---------- acertou ou errou ---------- */
let lido = null, tv;
function sugere(r) { for (const k in REG) REG[k].classList.toggle('dica', k === r); }
function olha() {
  const agora = Detecta.pagina(document, location.hostname), r = lido && Detecta.novidade(lido, agora);
  if (r) { sugere(r); diz(r === 'acerto' ? 'O site diz que você acertou. Confirme em Acertei ou Chutei' : 'O site diz que você errou. Clique em Errei para registrar'); }
  else if (lido && agora.acerto + agora.erro < lido.acerto + lido.erro) sugere(null);
  lido = agora;
}
const obs = new MutationObserver(() => { tv ||= setTimeout(() => { tv = 0; if (host.isConnected) olha(); }, 700); });

function alterna() {
  if (host.isConnected) { obs.disconnect(); clearTimeout(tv); tv = 0; fecha(); troca('mouse'); sugere(null); host.remove(); return; }
  document.documentElement.append(host); lido = null; olha(); conta();
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'data-correct'] });
}
window.__grifo = { alterna };
db.get(['materia', 'plano', 'escolhas']).then(x => { if (MAT.includes(x.materia)) mat.value = x.materia; plano = x.plano || {}; escolhas = x.escolhas || {}; mostraDestino(); });
desenha(); troca('mouse'); alterna();
})();
