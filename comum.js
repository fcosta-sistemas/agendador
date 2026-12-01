/* FCOSTA Sites: código usado por todas as páginas (site, painel, loja, pix, gerador) */
const FS = {
  api: "https://avvhnajfczdedlydkcrb.supabase.co",
  chave: "sb_publishable_y3y3sLLFrm5HrXDa2ttGTA_dl8vouP7",
  zapFcosta: "5511993509109",           /* WhatsApp do Sérgio (FCOSTA Sistemas & Apps) */
  versao: "1"
};

/* ---------- banco ---------- */
async function rpc(fn, corpo){
  const r = await fetch(FS.api + "/rest/v1/rpc/" + fn, {
    method: "POST", headers: {apikey: FS.chave, "Content-Type": "application/json"},
    body: JSON.stringify(corpo || {})
  });
  const txt = await r.text(); let d = null; try{ d = txt ? JSON.parse(txt) : null; }catch(e){}
  if(!r.ok){ const e = new Error((d && d.message) || ("http " + r.status)); e.codigo = d && d.message; throw e; }
  return d;
}
const ls = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set(k, v){ try{ v === null || v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} }
};

/* ---------- qual negócio (código curto) ---------- */
function slugAtual(){
  const q = new URLSearchParams(location.search).get("n");
  if(q){ const s = q.toLowerCase().trim(); ls.set("fs-slug", s); return s; }
  return ls.get("fs-slug") || "";
}
const tokKey = s => "fs-tok-" + s;

/* ---------- ajudantes ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl = v => (Number(v) || 0).toLocaleString("pt-BR", {style: "currency", currency: "BRL"});
const pad = n => String(n).padStart(2, "0");
const isoDe = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const hojeIso = () => isoDe(new Date());
const dataDe = iso => { const [y,m,d] = iso.split("-").map(Number); return new Date(y, m-1, d); };
const somaDias = (iso, n) => { const d = dataDe(iso); d.setDate(d.getDate() + n); return isoDe(d); };
const fmtDia = iso => dataDe(iso).toLocaleDateString("pt-BR", {weekday: "long", day: "2-digit", month: "2-digit"});
const fmtCurta = iso => dataDe(iso).toLocaleDateString("pt-BR", {day: "2-digit", month: "2-digit"});
const numero = v => { const n = Number(String(v == null ? "" : v).replace(/\./g, "").replace(",", ".")); return isFinite(n) ? n : 0; };
const soNumeros = s => String(s || "").replace(/\D/g, "");
function foneZap(f){ let n = soNumeros(f); if(!n) return ""; if(n.length <= 11) n = "55" + n; return n; }
function abrirZap(fone, texto){
  const n = foneZap(fone);
  const url = (n ? "https://wa.me/" + n : "https://wa.me/") + "?text=" + encodeURIComponent(texto || "");
  const w = window.open(url, "_blank"); if(!w) location.href = url;
}
function preencher(modelo, dados){ return String(modelo || "").replace(/\{(\w+)\}/g, (m, k) => dados[k] != null ? dados[k] : ""); }
async function copiarTexto(txt){
  try{ await navigator.clipboard.writeText(txt); return true; }catch(e){}
  const t = document.createElement("textarea"); t.value = txt; t.style.position = "fixed"; t.style.opacity = "0";
  document.body.appendChild(t); t.select(); let ok = false; try{ ok = document.execCommand("copy"); }catch(e){} t.remove(); return ok;
}

/* ---------- cores ---------- */
const PALETAS = [
  {nome: "Escuro e dourado", fundo: "#15100D", destaque: "#D9A84E", texto: "#F3EADC"},
  {nome: "Branco e azul",    fundo: "#F5F7FB", destaque: "#1E66F5", texto: "#1B2430"},
  {nome: "Rosa",             fundo: "#FFF4F8", destaque: "#D63384", texto: "#3A1D2B"},
  {nome: "Verde",            fundo: "#F2FAF5", destaque: "#1E9E5A", texto: "#15301F"},
  {nome: "Preto e vermelho", fundo: "#0E0E10", destaque: "#E23B3B", texto: "#F2F2F2"},
  {nome: "Roxo",             fundo: "#1A1326", destaque: "#9B6BFF", texto: "#EFE9FF"},
  {nome: "Laranja",          fundo: "#FFF8F0", destaque: "#EA6A12", texto: "#2E1E10"},
  {nome: "Azul escuro",      fundo: "#0D1726", destaque: "#38BDF8", texto: "#E8F1FA"}
];
function hexRgb(h){ h = String(h || "").replace("#", ""); if(h.length === 3) h = h.split("").map(c => c + c).join(""); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHex(r){ return "#" + r.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join(""); }
function misturar(a, b, p){ const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * p)); }
function claro(h){ const [r,g,b] = hexRgb(h); return (r*299 + g*587 + b*114) / 1000 > 150; }
function cores(cfg){
  const c = (cfg && cfg.cores) || {};
  const fundo = c.fundo || PALETAS[0].fundo, destaque = c.destaque || PALETAS[0].destaque, texto = c.texto || PALETAS[0].texto;
  return {fundo, destaque, texto, cartao: misturar(fundo, texto, .07), linha: misturar(fundo, texto, .16),
          suave: misturar(texto, fundo, .35), sobreDestaque: claro(destaque) ? "#111111" : "#FFFFFF"};
}
function aplicarTema(cfg){
  const c = cores(cfg), r = document.documentElement.style;
  r.setProperty("--fundo", c.fundo); r.setProperty("--destaque", c.destaque); r.setProperty("--texto", c.texto);
  r.setProperty("--cartao", c.cartao); r.setProperty("--linha", c.linha); r.setProperty("--suave", c.suave);
  r.setProperty("--sobre-destaque", c.sobreDestaque);
  let m = document.querySelector('meta[name="theme-color"]');
  if(!m){ m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
  m.content = c.fundo;
  return c;
}

/* ---------- ícone e app (manifesto) feitos na hora, com a logo e as cores do painel ---------- */
function carregarImg(src){ return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; }); }
async function desenharIcone(cfg, tam, faixa){
  const c = cores(cfg), cv = document.createElement("canvas"); cv.width = cv.height = tam;
  const x = cv.getContext("2d");
  x.fillStyle = c.fundo; x.fillRect(0, 0, tam, tam);
  const area = faixa ? tam * .56 : tam * .66, topo = faixa ? tam * .12 : (tam - area) / 2;
  let desenhou = false;
  if(cfg && cfg.logo){
    try{ const i = await carregarImg(cfg.logo); const e = Math.min(area / i.width, area / i.height);
      const w = i.width * e, h = i.height * e; x.drawImage(i, (tam - w) / 2, topo + (area - h) / 2, w, h); desenhou = true; }catch(e){}
  }
  if(!desenhou){
    const nome = ((cfg && (cfg.nome_curto || cfg.nome)) || "FC").trim();
    const ini = nome.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase() || "FC";
    x.fillStyle = c.destaque; x.beginPath(); x.arc(tam/2, topo + area/2, area/2, 0, Math.PI*2); x.fill();
    x.fillStyle = c.sobreDestaque; x.font = `800 ${Math.round(area*.42)}px system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(ini, tam/2, topo + area/2 + area*.03);
  }
  if(faixa){
    x.fillStyle = c.destaque; x.fillRect(0, tam*.74, tam, tam*.16);
    x.fillStyle = c.sobreDestaque; x.font = `800 ${Math.round(tam*.1)}px system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(faixa, tam/2, tam*.82 + tam*.005);
  }
  return cv.toDataURL("image/png");
}
/* tipo: "site" ou "painel". Cria o manifesto (nome, cores, ícone) com o que está salvo no painel. */
async function montarApp(cfg, slug, tipo){
  const base = new URL(tipo === "site" ? "./" : "../", location.href).href;
  const c = cores(cfg), nome = (cfg && cfg.nome) || "Meu negócio", curto = ((cfg && cfg.nome_curto) || nome).slice(0, 14);
  const faixa = tipo === "painel" ? "PAINEL" : "";
  const i192 = await desenharIcone(cfg, 192, faixa), i512 = await desenharIcone(cfg, 512, faixa);
  const man = tipo === "site"
    ? {id: base + "index.html?app=site&n=" + slug, name: nome, short_name: curto,
       start_url: base + "index.html?n=" + encodeURIComponent(slug), scope: base + "index.html"}
    : {id: base + "painel/?app=adm&n=" + slug, name: curto + " ADM", short_name: curto + " ADM",
       start_url: base + "painel/?n=" + encodeURIComponent(slug), scope: base + "painel/"};
  Object.assign(man, {display: "standalone", orientation: "portrait", background_color: c.fundo, theme_color: c.fundo, lang: "pt-BR",
    icons: [{src: i192, sizes: "192x192", type: "image/png", purpose: "any"},
            {src: i512, sizes: "512x512", type: "image/png", purpose: "any"},
            {src: i512, sizes: "512x512", type: "image/png", purpose: "maskable"}]});
  let link = document.querySelector('link[rel="manifest"]');
  if(!link){ link = document.createElement("link"); link.rel = "manifest"; document.head.appendChild(link); }
  link.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(man));
  let ap = document.querySelector('link[rel="apple-touch-icon"]');
  if(!ap){ ap = document.createElement("link"); ap.rel = "apple-touch-icon"; document.head.appendChild(ap); }
  ap.href = await desenharIcone(cfg, 180, faixa);
  let fav = document.querySelector('link[rel="icon"]');
  if(!fav){ fav = document.createElement("link"); fav.rel = "icon"; document.head.appendChild(fav); }
  fav.href = await desenharIcone(cfg, 64, "");
  let t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if(!t){ t = document.createElement("meta"); t.name = "apple-mobile-web-app-title"; document.head.appendChild(t); }
  t.content = man.short_name;
  if("serviceWorker" in navigator) navigator.serviceWorker.register(base + "sw.js", {scope: base}).catch(() => {});
}

/* ---------- instalar o app ---------- */
let pedidoInstalar = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedidoInstalar = e; document.dispatchEvent(new Event("pode-instalar")); });
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const jaInstalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
async function instalarApp(mostrarPassos){
  if(pedidoInstalar){ pedidoInstalar.prompt(); try{ await pedidoInstalar.userChoice; }catch(e){} pedidoInstalar = null; return; }
  mostrarPassos(ehIphone()
    ? ["Abra este link no <b>Safari</b>.", "Toque no botão <b>Compartilhar</b> (quadrado com seta para cima).", "Toque em <b>Adicionar à Tela de Início</b>.", "Toque em <b>Adicionar</b>."]
    : ["Abra este link no <b>Chrome</b>.", "Toque nos <b>3 pontinhos ⋮</b> lá em cima.", "Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.", "Confirme em <b>Instalar</b>."]);
}

/* ---------- fotos: diminui antes de mandar ---------- */
async function comprimirFoto(arquivo, max, png){
  const url = URL.createObjectURL(arquivo);
  try{
    const i = await carregarImg(url), e = Math.min(1, max / Math.max(i.width, i.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(i.width * e); cv.height = Math.round(i.height * e);
    const x = cv.getContext("2d"); if(!png){ x.fillStyle = "#ffffff"; x.fillRect(0, 0, cv.width, cv.height); }
    x.drawImage(i, 0, 0, cv.width, cv.height);
    return png ? cv.toDataURL("image/png") : cv.toDataURL("image/jpeg", .72);
  }finally{ URL.revokeObjectURL(url); }
}

/* ---------- vídeo do YouTube ---------- */
function idYoutube(u){ const m = String(u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : ""; }

/* ---------- Pix copia e cola ---------- */
function semAcento(s){ return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase(); }
function codigoPix(chave, nome, cidade, valor){
  const campo = (id, v) => id + String(v.length).padStart(2, "0") + v;
  const crc = s => { let c = 0xFFFF; for(let i = 0; i < s.length; i++){ c ^= s.charCodeAt(i) << 8; for(let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, "0"); };
  const p = campo("00","01") + campo("26", campo("00","br.gov.bcb.pix") + campo("01", String(chave).trim())) + campo("52","0000") + campo("53","986")
    + (valor > 0 ? campo("54", Number(valor).toFixed(2)) : "") + campo("58","BR") + campo("59", (semAcento(nome) || "LOJA").slice(0, 25))
    + campo("60", (semAcento(cidade) || "SAO PAULO").slice(0, 15)) + campo("62", campo("05","***")) + "6304";
  return p + crc(p);
}

/* ---------- planos ---------- */
const PLANOS = {teste: "Teste de 7 dias", tri: "3 meses", ano: "1 ano", vita: "Vitalício"};
function textoValidade(v){
  if(!v) return "Vitalício (não vence)";
  const d = new Date(v), dias = Math.ceil((d - new Date()) / 864e5);
  const dt = d.toLocaleDateString("pt-BR");
  return dias < 0 ? `Venceu em ${dt}` : dias === 0 ? `Vence hoje (${dt})` : `Vence em ${dt} (faltam ${dias} dia${dias > 1 ? "s" : ""})`;
}
