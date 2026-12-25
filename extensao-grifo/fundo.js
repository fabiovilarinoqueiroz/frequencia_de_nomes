// Serviço de fundo: injeta a barra, recorta o print e mantém o contador no ícone.
chrome.action.onClicked.addListener(async tab => {
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['detecta.js', 'grifo.js'] });
  } catch {
    // páginas do Chrome, a loja de extensões e o leitor de PDF não aceitam extensões
    chrome.action.setTitle({ tabId: tab.id, title: 'O Chrome não deixa desenhar nesta página' });
    chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
  }
});

async function contador() {
  const n = Object.keys(await chrome.storage.local.get(null)).filter(k => k.startsWith('q:')).length;
  chrome.action.setBadgeBackgroundColor({ color: '#1f3ec9' });
  chrome.action.setBadgeText({ text: n ? String(n) : '' });
}
chrome.storage.onChanged.addListener(contador);
chrome.runtime.onStartup.addListener(contador);
chrome.runtime.onInstalled.addListener(contador);

async function print(tab, { rect, largura }) {
  const url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  const img = await createImageBitmap(await (await fetch(url)).blob());
  const k = img.width / largura; // cobre zoom e telas de alta densidade
  const w = Math.max(1, Math.round(rect.w * k)), h = Math.max(1, Math.round(rect.h * k));
  const f = Math.min(1, 1800 / Math.max(w, h));
  const cv = new OffscreenCanvas(Math.round(w * f), Math.round(h * f));
  cv.getContext('2d').drawImage(img, rect.x * k, rect.y * k, w, h, 0, 0, cv.width, cv.height);
  const b = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return 'data:image/png;base64,' + btoa(s);
}

chrome.runtime.onMessage.addListener((m, de, responde) => {
  if (m.t === 'print') {
    print(de.tab, m).then(img => responde({ img }), e => responde({ erro: String(e?.message || e) }));
    return true;
  }
  // endereço do programa, que vai na mensagem para o Claude saber onde registrar
  if (m.t === 'programa' && de.tab?.url?.startsWith('https://claude.ai/')) chrome.storage.local.set({ programa: de.tab.url });
  if (m.t === 'abre') chrome.storage.local.get('conversa').then(({ conversa }) => chrome.tabs.create({ url: conversa || 'https://claude.ai/recents' }));
});
