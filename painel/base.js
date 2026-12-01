/* FCOSTA Sites: parte comum do painel e da loja (entrar, telas, botão Voltar) */
let SLUG = slugAtual(), TOKEN = SLUG ? ls.get(tokKey(SLUG)) : null, CFG = {}, INFO = null;
const BASE = new URL("../", location.href).href;
const linkSite = () => BASE + "index.html?n=" + encodeURIComponent(SLUG);
const linkPainel = () => BASE + "painel/?n=" + encodeURIComponent(SLUG);

/* ---------- telas: uma coisa por vez ---------- */
const TELAS = {};             /* função que roda ao abrir cada tela */
let telaAtual = "", telaAnterior = "";
function mostrar(id){
  document.querySelectorAll("[data-tela]").forEach(s => s.hidden = s.id !== id);
  telaAnterior = telaAtual; telaAtual = id; window.scrollTo(0, 0);
  if(TELAS[id]) TELAS[id]();
}
function ir(id){ history.pushState({t: id}, ""); mostrar(id); }
function voltar(){ history.back(); }
let avisoSair = null;
function prenderVoltar(inicio){
  history.replaceState({t: "_base"}, ""); history.pushState({t: inicio}, "");
  window.onpopstate = e => {
    const t = e.state && e.state.t;
    if(!t || t === "_base"){
      history.pushState({t: inicio}, ""); mostrar(inicio);
      if(avisoSair) avisoSair();
      return;
    }
    mostrar(t);
  };
}
document.addEventListener("click", e => { const v = e.target.closest("[data-voltar]"); if(v){ e.preventDefault(); voltar(); } });

/* ---------- mensagens na tela ---------- */
function msg(id, texto, ok){ const m = $(id); if(!m) return; m.textContent = texto || ""; m.className = "msg " + (texto ? (ok ? "ok" : "erro") : ""); }
/* botão que precisa de 2 toques para confirmar (excluir, cancelar) */
function doisToques(btn, acao, texto){
  if(btn.dataset.armado){ delete btn.dataset.armado; acao(); return; }
  const antes = btn.innerHTML; btn.dataset.armado = 1; btn.innerHTML = texto || "Toque de novo para confirmar";
  setTimeout(() => { if(btn.dataset.armado){ delete btn.dataset.armado; btn.innerHTML = antes; } }, 4000);
}

/* ---------- banco com a sessão ---------- */
async function adm(fn, args){
  try{ return await rpc(fn, Object.assign({p_token: TOKEN}, args || {})); }
  catch(e){
    if(e.codigo === "sessao"){ TOKEN = null; ls.set(tokKey(SLUG), null); if(window.semSessao) window.semSessao(); }
    else if(e.codigo === "vencido"){ if(window.planoVencido) window.planoVencido(); }
    throw e;
  }
}

/* topo com logo e nome */
function desenharTopo(el, sub){
  const c = CFG || {}, nome = c.nome || (INFO && INFO.nome) || "";
  const ini = nome.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  el.innerHTML = `${c.logo ? `<img src="${c.logo}" alt="">` : ini ? `<span class="av">${esc(ini)}</span>` : ""}<div class="t"><b>${esc(nome)}</b><small>${esc(sub || "")}</small></div>`;
}
