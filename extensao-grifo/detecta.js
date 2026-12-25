// Leitura do resultado da questão a partir do texto visível. Sem acesso à página: só recebe texto.
globalThis.Detecta = (() => {
  const limpo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // "questões que você errou" e "você acertou 12 de 20" são menus e estatísticas, não resultado
  const ACERTOU = /(?<!que )\bvoce acertou\b(?!\s*:?\s*\d)|\bsua resposta (?:esta|foi) (?:correta|certa)\b/g;
  const ERROU = /(?<!que )\bvoce errou\b(?!\s*:?\s*\d)|\bsua resposta (?:esta|foi) (?:incorreta|errada)\b/g;
  const conta = texto => { const t = limpo(texto); return { acerto: (t.match(ACERTOU) || []).length, erro: (t.match(ERROU) || []).length }; };
  // compara duas leituras da página: só vale o que apareceu depois
  const novidade = (a, d) => { const x = d.acerto > a.acerto, y = d.erro > a.erro; return x === y ? null : x ? 'acerto' : 'erro'; };
  const rot = s => s.length === 1 ? s.toUpperCase() : s[0].toUpperCase() + s.slice(1);
  const acha = (t, L) => { for (const r of L) { const m = r.exec(t); if (m) return rot(m[1]); } return ''; };
  const FIM = '(?=\\s*(?:[.,;!)]|\\n|$))';
  function questao(texto) {
    const t = limpo(texto), n = conta(texto);
    return {
      resultado: n.acerto === n.erro ? null : n.acerto > n.erro ? 'acerto' : 'erro',
      gabarito: acha(t, [
        new RegExp('\\b(?:gabarito|resposta(?: correta| certa)?|alternativa correta)(?: e)?\\s*:?\\s*(?:(?:letra|alternativa)\\s+)?\\(?([a-e]|certo|errado)\\)?' + FIM),
        /\b(?:gabarito|correta|resposta)\b[^\n.]{0,25}\bletra\s+([a-e])\b/]),
      marcou: acha(t, [new RegExp('\\b(?:voce (?:marcou|selecionou|respondeu|assinalou)|sua resposta)\\s*:?\\s*(?:a\\s+)?(?:(?:letra|alternativa)\\s+)?\\(?([a-e]|certo|errado)\\)?' + FIM)]),
    };
  }
  // como cada site de questões sinaliza o resultado na página: [seletor, texto exigido]
  const SITES = [
    [/(^|\.)tecconcursos\.com\.br$/, ['.questao-enunciado-resolucao-acertou'], ['.questao-enunciado-resolucao-errou']],
    [/^elite\.qconcursos\.com$/, ['[data-e2e="question-feedback"]', /^parabens/], ['[data-e2e="question-feedback"]', /^incorreto/]],
    [/(^|\.)qconcursos\.com$/, ['.q-question-is-correct'], ['.q-question-is-wrong']],
    [/^concursos\.estrategia\.com$/, ['[id="btn-tag-label"]', /^certa$/], ['[id="btn-tag-label"]', /^errada$/]],
  ];
  // sinal do site quando existe; senão, a frase "você acertou" ou "você errou"
  function pagina(doc, dominio) {
    const site = SITES.find(x => x[0].test(dominio));
    const n = ([sel, txt]) => [...doc.querySelectorAll(sel)].filter(e => e.getClientRects().length && (!txt || txt.test(limpo(e.textContent).trim()))).length;
    const c = site ? { acerto: n(site[1]), erro: n(site[2]) } : { acerto: 0, erro: 0 };
    return c.acerto + c.erro ? c : conta(doc.body.innerText);
  }
  const letra = s => { const m = /^\s*\(?([a-e])(?:[)\s.\-–]|$)|^\s*(certo|errado)\b/i.exec(s || ''); return m ? rot((m[1] || m[2]).toLowerCase()) : ''; };
  return { conta, pagina, novidade, questao, letra };
})();
