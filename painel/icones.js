/* Troca os emojis do começo dos botões por ícones de traço fino (mesma cor do texto).
   Assim o painel fica com cara de aplicativo profissional em qualquer celular. */
(function(){
  const P = {
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    lista: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    dinheiro: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    sacola: '<path d="M5 8h14l-1 12.5H6L5 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    lapis: '<path d="m4 20 1-4L16 5l3 3L8 19l-4 1Z"/><path d="m14 7 3 3"/>',
    caixa: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    megafone: '<path d="M4 10v4h3l8 4.5V5.5L7 10H4Z"/><path d="M18.5 9a4 4 0 0 1 0 6M7 14l1.5 5h2.5L10 15"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7 10 4.5h4L15.5 7"/>',
    imagem: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 8.5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/>',
    engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/><circle cx="12" cy="12" r="6.6"/>',
    enviar: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/>',
    celular: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 8v6.5M9.5 12l2.5 2.5 2.5-2.5M10.5 18.5h3"/>',
    power: '<path d="M12 3v8"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0"/>',
    tag: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8 8-9-8Z"/><circle cx="8" cy="8.5" r="1.4"/>',
    paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.6-1.3-2 0-3.3.8-.8 2-.7 3-.7 2.2 0 4-1.3 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>',
    fone: '<path d="M5 3.5h3.5l1.5 4.5-2.3 1.4a11 11 0 0 0 5 5L14 12l4.5 1.5V17a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    chat: '<path d="M4 5.5h16v10H9.5L5 19.5v-4H4v-10Z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
    pix: '<path d="m12 2.8 9.2 9.2-9.2 9.2L2.8 12 12 2.8Z"/><path d="m8 12 4-4 4 4-4 4-4-4Z"/>',
    estrela: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8L12 3Z"/>',
    chave: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16.5 6.5 19 9M14 9l2 2"/>',
    sair: '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/>',
    ponto: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    lixo: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
    salvar: '<path d="M5 3.5h11l3.5 3.5v13.5h-15V3.5Z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
    menos: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    esq: '<path d="m14.5 5-7 7 7 7"/>',
    dir: '<path d="m9.5 5 7 7-7 7"/>',
    brilho: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    pino: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    nota: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 12h.01M17 12h.01"/><circle cx="12" cy="12" r="2.2"/>',
    casa: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>',
    festa: '<path d="m4 20 5-13 8 8-13 5Z"/><path d="M14 3.5c.3 1.6-.3 3-1.5 4M20.5 10c-1.6-.3-3 .3-4 1.5M18 3.5v.01M20.5 6.5v.01"/>'
  };
  const E = {"📅":"cal","📋":"lista","💰":"dinheiro","🛒":"sacola","🛍":"sacola","📝":"lapis","✏":"lapis","📦":"caixa","📢":"megafone","📣":"megafone",
    "📷":"camera","🖼":"imagem","🎬":"video","⚙":"engrenagem","📤":"enviar","🌐":"globo","📲":"celular","⏻":"power","🏷":"tag","🎨":"paleta","📞":"fone",
    "🕘":"relogio","⏰":"relogio","💬":"chat","💠":"pix","⭐":"estrela","🔑":"chave","🚪":"sair","✅":"check","🔴":"ponto","🗑":"lixo","💾":"salvar",
    "➖":"menos","➕":"mais","◀":"esq","▶":"dir","👋":"brilho","📍":"pino","💵":"nota","🎉":"festa","🏠":"casa"};
  const svg = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const RX = /^\s*(\p{Extended_Pictographic}|[◀▶➕➖⏻])️?\s*/u;
  window.iconeSvg = n => P[n] ? svg(n) : "";

  function trocar(el){
    /* primeiro pedaço de texto do elemento (direto ou dentro de um <span>) */
    let n = el.firstChild;
    while(n && n.nodeType === 3 && !n.textContent.trim()) n = n.nextSibling;
    if(!n) return;
    if(n.nodeType === 1 && n.tagName === "SPAN" && !n.classList.contains("ic")){ const t = n.firstChild; if(t && t.nodeType === 3) n = t; else return; }
    if(n.nodeType !== 3) return;
    const m = n.textContent.match(RX); if(!m) return;
    const nome = E[m[1]]; if(!nome) return;
    n.textContent = n.textContent.slice(m[0].length);
    const tmp = document.createElement("span"); tmp.innerHTML = svg(nome);
    n.parentNode.insertBefore(tmp.firstChild, n);
  }
  const SEL = ".b,.voltar,.faixa,h1,.tab,label.b,.ttl";
  function varrer(raiz){ (raiz.matches && raiz.matches(SEL) ? [raiz] : []).concat([...raiz.querySelectorAll(SEL)]).forEach(trocar); }
  let fila = false;
  function rodar(){ fila = false; varrer(document.body); }
  document.addEventListener("DOMContentLoaded", () => {
    rodar();
    new MutationObserver(() => { if(!fila){ fila = true; requestAnimationFrame(rodar); } }).observe(document.body, {childList: true, subtree: true, characterData: true});
  });
})();
