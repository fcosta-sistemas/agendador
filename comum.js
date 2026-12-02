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
  {nome: "Azul escuro",      fundo: "#0D1726", destaque: "#38BDF8", texto: "#E8F1FA"},
  {nome: "Rosé e nude",      fundo: "#FBF6F3", destaque: "#B5706B", texto: "#4A3A38"},
  {nome: "Preto e rosé",     fundo: "#1A1214", destaque: "#E3A9A2", texto: "#F6ECE9"}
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
  /* tons extras para o brilho dos botões e das bordas (feitos com as 3 cores escolhidas) */
  r.setProperty("--destaque-claro", misturar(c.destaque, "#FFFFFF", .32)); r.setProperty("--destaque-escuro", misturar(c.destaque, "#000000", .28));
  r.setProperty("--destaque-suave", misturar(c.fundo, c.destaque, .14)); r.setProperty("--fundo-2", misturar(c.fundo, c.texto, .04));
  r.setProperty("--claro", claro(c.fundo) ? "1" : "0");
  document.documentElement.dataset.fonte = (cfg && cfg.fonte) || (typeof ramoDe === "function" && ramoDe(cfg) && ramoDe(cfg).fonte) || "forte";
  document.documentElement.dataset.fundo = claro(c.fundo) ? "claro" : "escuro";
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

/* ---------- PAINEL DE EXEMPLO (?n=exemplo): abre sem senha e sem código ----------
   Tudo fica só neste aparelho, enquanto a aba estiver aberta. Não usa o banco e não vê dados de nenhum cliente. */
const DEMO_SLUG = "exemplo";
const ehDemo = () => slugAtual() === DEMO_SLUG;
/* prazo do exemplo: o gerador põe &t=... no link (vale 1 dia). Sem prazo ou vencido, não abre. */
const DEMO_HORAS = 24;
const demoSoma = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 36, 7).toString(36);
const demoCodigo = ms => { const b = Math.floor(ms / 60000).toString(36); return b + demoSoma(b); };
function demoPrazo(){
  const ler = c => { c = String(c || "").toLowerCase(); const b = c.slice(0, -1); return b && demoSoma(b) === c.slice(-1) ? parseInt(b, 36) * 60000 : 0; };
  const q = new URLSearchParams(location.search).get("t");
  let ate = ler(q);
  if(ate && ate - Date.now() <= DEMO_HORAS * 3600000 + 60000){ ls.set("fs-demo-ate", q); } else ate = ler(ls.get("fs-demo-ate"));
  return ate;
}
if(ehDemo() && !(demoPrazo() > Date.now())){
  ls.set(tokKey(DEMO_SLUG), null);
  try{ Object.keys(localStorage).filter(k => k.startsWith("fs-demo2")).forEach(k => localStorage.removeItem(k)); }catch(e){}
  rpc = async () => { const e = new Error("exemplo"); e.codigo = "exemplo"; throw e; };
  document.addEventListener("DOMContentLoaded", () => {
    const f = document.createElement("div");
    f.style.cssText = "position:fixed;inset:0;z-index:99;background:#FBF6F3;color:#4A3A38;display:grid;place-items:center;padding:24px;text-align:center;font:17px/1.5 system-ui,sans-serif";
    f.innerHTML = '<div style="max-width:380px"><h1 style="font-size:24px;margin:0 0 10px">O teste terminou</h1><p style="margin:0 0 18px">Este link de exemplo valia por 1 dia. Gostou? Fale com o Sérgio para ter o sistema do seu negócio.</p>'
      + '<a href="https://wa.me/' + FS.zapFcosta + '?text=' + encodeURIComponent("Olá, Sérgio! Testei o painel de exemplo e quero o sistema para o meu negócio.") + '" style="display:inline-block;background:#25D366;color:#0B2E17;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:12px">Falar no WhatsApp</a></div>';
    document.body.appendChild(f);
  });
} else if(ehDemo()){
  ls.set(tokKey(DEMO_SLUG), "demo");
  const hj = hojeIso(), ont = somaDias(hj, -1), amanha = somaDias(hj, 1);
  const uid = () => "d" + Math.random().toString(36).slice(2, 10);
  const inicial = () => ({
    config: {nome: "Studio Bella Beleza", nome_curto: "Studio Bella", slogan: "Sobrancelhas, cílios, unhas e cabelo. Atendimento com hora marcada, sem fila.",
      botao_texto: "Agendar pelo WhatsApp", fonte: "forte",
      sobre: "Somos um estúdio de beleza no Itaim Paulista.\nCada atendimento é feito com calma, material descartável e produtos de qualidade.\n\n(Este é um site de exemplo: nome, cores, fotos, serviços e preços mudam pelo painel.)",
      whatsapp: FS.zapFcosta, endereco: "Itaim Paulista, São Paulo - SP", instagram: "", assinatura: "Studio Bella",
      cores: {fundo: "#15100D", destaque: "#D9A84E", texto: "#F3EADC"},
      capa: "https://images.unsplash.com/photo-1773904215697-e6c21fc27ac2?auto=format&fit=crop&w=1600&q=70",
      avisos: [{texto: "Dezembro com horários extras aos domingos. Garanta o seu!", data: hj}, {texto: "Novo: lash lifting com hidratação inclusa.", data: ont}],
      horario: {intervalo: 30, dias: {0:{aberto:false,abre:"09:00",fecha:"13:00"},1:{aberto:true,abre:"09:00",fecha:"19:00"},2:{aberto:true,abre:"09:00",fecha:"19:00"},
        3:{aberto:true,abre:"09:00",fecha:"19:00"},4:{aberto:true,abre:"09:00",fecha:"20:00"},5:{aberto:true,abre:"09:00",fecha:"20:00"},6:{aberto:true,abre:"08:00",fecha:"17:00"}}},
      servicos: [{cat:"Sobrancelhas",nome:"Design de sobrancelhas",desc:"Desenho no formato do rosto",preco:35,min:30,ativo:true},
        {cat:"Sobrancelhas",nome:"Design com henna",desc:"Preenche as falhas por até 15 dias",preco:45,min:45,ativo:true},
        {cat:"Sobrancelhas",nome:"Micropigmentação fio a fio",desc:"Efeito natural, dura de 1 a 2 anos",preco:350,min:120,ativo:true},
        {cat:"Cílios",nome:"Lash lifting",desc:"Curvatura natural com hidratação",preco:120,min:60,ativo:true},
        {cat:"Cílios",nome:"Extensão fio a fio",desc:"Volume leve e natural",preco:150,min:120,ativo:true},
        {cat:"Unhas",nome:"Mão",desc:"Cutilagem e esmaltação",preco:30,min:40,ativo:true},
        {cat:"Unhas",nome:"Pé e mão",desc:"Completo",preco:55,min:80,ativo:true},
        {cat:"Unhas",nome:"Esmaltação em gel",desc:"Dura até 3 semanas",preco:70,min:60,ativo:true},
        {cat:"Cabelo",nome:"Corte feminino",desc:"Lavagem e finalização",preco:60,min:60,ativo:true},
        {cat:"Cabelo",nome:"Escova",desc:"Lisa ou modelada",preco:50,min:45,ativo:true}]},
    agenda: [
      {id:uid(),data:ont,hora:"10:00",nome:"Ana Paula",fone:"",servico:"Design com henna",preco:45,valor:45,feito:true},
      {id:uid(),data:ont,hora:"14:00",nome:"Juliana",fone:"",servico:"Lash lifting",preco:120,valor:120,feito:true},
      {id:uid(),data:hj,hora:"09:30",nome:"Mariana",fone:"",servico:"Design de sobrancelhas",preco:35,valor:35,feito:true},
      {id:uid(),data:hj,hora:"11:00",nome:"Fernanda",fone:"",servico:"Micropigmentação fio a fio",preco:350,valor:null,feito:false},
      {id:uid(),data:hj,hora:"15:30",nome:"Carla",fone:"",servico:"Corte feminino",preco:60,valor:null,feito:false},
      {id:uid(),data:amanha,hora:"10:00",nome:"Beatriz",fone:"",servico:"Design com henna",preco:45,valor:null,feito:false}],
    saidas: [{id:uid(),data:hj,descricao:"Material (henna e lâminas)",valor:40}],
    midia: [{id:"m0",tipo:"foto",url:"https://images.unsplash.com/photo-1589710751893-f9a6770ad71b?auto=format&fit=crop&w=900&q=70",legenda:"Extensão de cílios"}, {id:"m1",tipo:"foto",url:"https://images.unsplash.com/photo-1632345031435-8727f6897d53?auto=format&fit=crop&w=900&q=70",legenda:"Unhas"}, {id:"m2",tipo:"foto",url:"https://images.unsplash.com/photo-1516220362602-dba5272034e7?auto=format&fit=crop&w=900&q=70",legenda:"Sobrancelhas"}, {id:"m3",tipo:"foto",url:"https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=900&q=70",legenda:"Escova"}, {id:"m4",tipo:"foto",url:"https://images.unsplash.com/photo-1610992015762-45dca7fa3a85?auto=format&fit=crop&w=900&q=70",legenda:"Esmaltação"}, {id:"m5",tipo:"foto",url:"https://images.unsplash.com/photo-1770999086860-143f54adf01b?auto=format&fit=crop&w=900&q=70",legenda:"Cílios"}, {id:"m6",tipo:"foto",url:"https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?auto=format&fit=crop&w=900&q=70",legenda:"Cabelo"}, {id:"m7",tipo:"foto",url:"https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=70",legenda:"Produtos"}],
    produtos: [{id:"p1",nome:"Sérum para sobrancelhas",custo:25,preco:59,estoque:8},{id:"p2",nome:"Pinça profissional",custo:15,preco:35,estoque:5},
      {id:"p3",nome:"Óleo para cutículas",custo:8,preco:22,estoque:14},{id:"p4",nome:"Máscara de cílios",custo:18,preco:45,estoque:6},{id:"p5",nome:"Esmalte em gel",custo:12,preco:29,estoque:20}],
    fiados: [{id:"f1",data:ont,nome:"Patrícia",fone:"",descricao:"Sérum para sobrancelhas",valor:59,pago:false}],
    movs: [{id:uid(),data:hj,tipo:"venda",descricao:"Pinça profissional",valor:35,produto_id:"p2",qtd:1,fiado_id:null}]
  });
  /* exemplo por ramo: ?n=exemplo&t=...&r=dentista (fica guardado enquanto navega entre site e painel) */
  const rq = new URLSearchParams(location.search).get("r");
  if(rq !== null) ls.set("fs-demo-ramo", rq);
  const ramoEx = typeof RAMOS !== "undefined" && RAMOS[ls.get("fs-demo-ramo")] && ls.get("fs-demo-ramo") !== "outro" ? ls.get("fs-demo-ramo") : "";
  const CHAVE = "fs-demo2" + (ramoEx ? "-" + ramoEx : "");
  const NOMES_EX = {barbearia: "Barbearia Dom Corte", sobrancelha: "Atelier Bella Sobrancelhas", salao: "Salão Bella Mulher", unhas: "Esmalteria Bella",
    estetica: "Espaço Equilíbrio Estética", dentista: "Clínica Sorriso Leste", medico: "Clínica Vida Leste", psicologia: "Espaço Acolher Psicologia",
    fisio: "Movimento Fisio e Pilates", pet: "Pet Feliz Banho e Tosa", oficina: "Oficina Leste Automotiva", personal: "Treino Certo Personal"};
  const inicialRamo = () => {
    const d = inicial(), r = RAMOS[ramoEx], nome = NOMES_EX[ramoEx] || r.nome, sv = listaRamo(r);
    Object.assign(d.config, {ramo: ramoEx, nome, nome_curto: ({barbearia: "Dom Corte", sobrancelha: "Atelier Bella", salao: "Bella Mulher", unhas: "Esmalteria", estetica: "Equilíbrio", dentista: "Sorriso Leste", medico: "Vida Leste", psicologia: "Acolher", fisio: "Movimento", pet: "Pet Feliz", oficina: "Oficina Leste", personal: "Treino Certo"})[ramoEx] || nome.slice(0, 14), slogan: r.slogan,
      sobre: r.sobre + "\n\n(Este é um site de exemplo: nome, cores, fotos, serviços e preços mudam pelo painel.)",
      botao_texto: r.botao, fonte: r.fonte, cores: Object.assign({}, r.cores), capa: r.capa ? fotoU(r.capa, 1600) : "", servicos: sv, esconder_precos: !!r.semPreco,
      registro: r.registro ? r.registro + "-SP 00000 (exemplo)" : "", assinatura: nome,
      avisos: [{texto: "Agenda de dezembro aberta. Garanta o seu horário!", data: hj}]});
    const nomes = ["Ana Paula", "Juliana", "Mariana", "Fernanda", "Carla", "Beatriz"], dias = [ont, ont, hj, hj, hj, amanha], horas = ["10:00", "14:00", "09:30", "11:00", "15:30", "10:00"];
    d.agenda = sv.length ? nomes.map((n, i) => { const s = sv[i % sv.length]; return {id: uid(), data: dias[i], hora: horas[i], nome: n, fone: "", servico: s.nome, preco: s.preco, valor: i < 3 ? s.preco : null, feito: i < 3}; }) : [];
    d.midia = [];
    d.produtos = (r.produtos || []).map(([n, c, p], i) => ({id: "p" + (i + 1), nome: n, custo: c, preco: p, estoque: 6 + i * 3}));
    d.fiados = []; d.movs = []; d.saidas = [{id: uid(), data: hj, descricao: "Material de consumo", valor: 40}];
    return d;
  };
  let DB; try{ DB = JSON.parse(localStorage.getItem(CHAVE)); }catch(e){}
  if(!DB) DB = ramoEx ? inicialRamo() : inicial();
  const grava = () => { try{ localStorage.setItem(CHAVE, JSON.stringify(DB)); }catch(e){} };
  const erro = c => { const e = new Error(c); e.codigo = c; throw e; };
  const ativos = l => l.filter(x => !x.cancelado);
  const F = {
    fs_publico: () => ({slug: DEMO_SLUG, nome: DB.config.nome, config: DB.config, ativo: true, midia: DB.midia}),
    fs_info: () => ({slug: DEMO_SLUG, nome: DB.config.nome, plano: "vita", validade: null, vencido: false, config: DB.config}),
    fs_entrar: () => "demo", fs_sair: () => null, fs_dica: () => "", fs_trocar_senha: () => null,
    fs_ativar: () => ({slug: DEMO_SLUG, token: "demo"}), fs_nova_senha: () => ({token: "demo"}), fs_renovar: () => ({validade: null}),
    fs_config_salvar: a => { Object.assign(DB.config, a.p_config); return DB.config; },
    fs_agenda_dia: a => ativos(DB.agenda).filter(x => x.data === a.p_data).sort((x, y) => x.hora < y.hora ? -1 : 1),
    fs_agenda_salvar: a => {
      if(!String(a.p_nome || "").trim()) erro("nome");
      const h = String(a.p_hora).slice(0, 5);
      if(ativos(DB.agenda).some(x => x.data === a.p_data && x.hora === h && x.id !== a.p_id)) erro("ocupado");
      let x = a.p_id && DB.agenda.find(y => y.id === a.p_id);
      if(!x){ x = {id: uid(), feito: false, valor: null}; DB.agenda.push(x); }
      Object.assign(x, {data: a.p_data, hora: h, nome: a.p_nome.trim(), fone: a.p_fone, servico: a.p_servico, preco: a.p_preco}); return x.id; },
    fs_agenda_feito: a => { const x = DB.agenda.find(y => y.id === a.p_id); if(x){ x.feito = !!a.p_feito; x.valor = a.p_valor != null ? a.p_valor : (x.valor != null ? x.valor : x.preco); } },
    fs_agenda_cancelar: a => { const x = DB.agenda.find(y => y.id === a.p_id); if(x) x.cancelado = true; },
    fs_caixa: a => ({
      entradas: ativos(DB.agenda).filter(x => x.feito && x.data >= a.p_de && x.data <= a.p_ate).map(x => ({id: x.id, data: x.data, hora: x.hora, nome: x.nome, servico: x.servico, valor: x.valor != null ? x.valor : (x.preco || 0)})),
      saidas: ativos(DB.saidas).filter(x => x.data >= a.p_de && x.data <= a.p_ate)}),
    fs_saida_salvar: a => { if(!(a.p_valor > 0)) erro("valor"); DB.saidas.push({id: uid(), data: a.p_data || hojeIso(), descricao: a.p_descricao, valor: a.p_valor}); },
    fs_saida_cancelar: a => { const x = DB.saidas.find(y => y.id === a.p_id); if(x) x.cancelado = true; },
    fs_midia_add: a => { const i = uid(); DB.midia.unshift({id: i, tipo: a.p_tipo, url: a.p_url, legenda: a.p_legenda}); return i; },
    fs_midia_del: a => { DB.midia = DB.midia.filter(x => x.id !== a.p_id); },
    fs_lj_dados: a => ({
      produtos: ativos(DB.produtos).filter(p => !p.excluido).sort((x, y) => x.nome.localeCompare(y.nome)),
      fiados: ativos(DB.fiados).filter(f => !f.pago || f.data >= a.p_de).map(f => { const pg = ativos(DB.movs).filter(m => m.fiado_id === f.id);
        return Object.assign({}, f, {abatido: pg.reduce((s, m) => s + m.valor, 0), pagamentos: pg.map(m => ({id: m.id, data: m.data, valor: m.valor}))}); }),
      movs: ativos(DB.movs).filter(m => m.data >= a.p_de && m.data <= a.p_ate).slice().reverse()}),
    fs_lj_produto_salvar: a => { let p = a.p_id && DB.produtos.find(x => x.id === a.p_id);
      if(!p){ p = {id: uid()}; DB.produtos.push(p); }
      Object.assign(p, {nome: a.p_nome.trim(), custo: a.p_custo || 0, preco: a.p_preco || 0, estoque: a.p_estoque != null ? a.p_estoque : (p.estoque || 0)}); return p.id; },
    fs_lj_produto_excluir: a => { const p = DB.produtos.find(x => x.id === a.p_id); if(p) p.excluido = true; },
    fs_lj_chegou: a => { const p = DB.produtos.find(x => x.id === a.p_id); if(!p) erro("dados"); p.estoque += a.p_qtd || 0;
      if(a.p_valor > 0) DB.movs.push({id: uid(), data: hojeIso(), tipo: "saida", descricao: "Compra: " + p.nome, valor: a.p_valor, produto_id: p.id, qtd: a.p_qtd}); },
    fs_lj_vender: a => { if(!(a.p_valor > 0)) erro("valor"); const q = a.p_qtd || 1; const p = a.p_produto && DB.produtos.find(x => x.id === a.p_produto);
      if(p) p.estoque -= q; const d = (q !== 1 ? q + "x " : "") + ((a.p_descricao || "").trim() || (p && p.nome) || "Venda"); const i = uid();
      if(a.p_fiado){ if(!String(a.p_nome || "").trim()) erro("nome"); DB.fiados.push({id: i, data: hojeIso(), nome: a.p_nome.trim(), fone: a.p_fone, descricao: d, valor: a.p_valor, produto_id: a.p_produto, qtd: q, pago: false}); }
      else DB.movs.push({id: i, data: hojeIso(), tipo: "venda", descricao: d, valor: a.p_valor, produto_id: a.p_produto, qtd: q});
      return i; },
    fs_lj_mov_add: a => { if(!(a.p_valor > 0)) erro("valor"); DB.movs.push({id: uid(), data: a.p_data || hojeIso(), tipo: a.p_tipo, descricao: a.p_descricao, valor: a.p_valor}); },
    fs_lj_mov_cancelar: a => { const m = DB.movs.find(x => x.id === a.p_id && !x.cancelado); if(!m) return; m.cancelado = true;
      const p = m.produto_id && DB.produtos.find(x => x.id === m.produto_id);
      if(p){ if(m.tipo === "venda") p.estoque += m.qtd || 1; else if(m.tipo === "saida") p.estoque -= m.qtd || 0; }
      if(m.fiado_id){ const f = DB.fiados.find(x => x.id === m.fiado_id); if(f) f.pago = false; } },
    fs_lj_fiado_abater: a => { const f = DB.fiados.find(x => x.id === a.p_id && !x.cancelado && !x.pago); if(!f) erro("dados");
      const ja = ativos(DB.movs).filter(m => m.fiado_id === f.id).reduce((s, m) => s + m.valor, 0);
      const v = Math.min(a.p_valor != null ? a.p_valor : f.valor - ja, f.valor - ja); if(v <= 0) erro("valor");
      DB.movs.push({id: uid(), data: hojeIso(), tipo: "entrada", descricao: "Fiado pago: " + f.nome, valor: v, fiado_id: f.id});
      if(ja + v >= f.valor) f.pago = true; },
    fs_lj_fiado_excluir: a => { const f = DB.fiados.find(x => x.id === a.p_id && !x.cancelado); if(!f) return; f.cancelado = true;
      const p = f.produto_id && DB.produtos.find(x => x.id === f.produto_id); if(p) p.estoque += f.qtd || 1;
      DB.movs.forEach(m => { if(m.fiado_id === f.id) m.cancelado = true; }); }
  };
  rpc = async (fn, corpo) => {
    if(!F[fn]) erro("exemplo");
    const r = F[fn](corpo || {}); grava();
    return r === undefined ? null : JSON.parse(JSON.stringify(r));
  };
  document.addEventListener("DOMContentLoaded", () => {
    const f = document.createElement("div");
    f.setAttribute("role", "note");
    f.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:80;height:34px;display:flex;align-items:center;justify-content:center;gap:10px;white-space:nowrap;overflow:hidden;"
      + "background:var(--destaque,#D9A84E);color:var(--sobre-destaque,#111);font:700 13px/1 system-ui,sans-serif;padding:0 12px;padding-top:env(safe-area-inset-top,0px);box-sizing:content-box";
    const ate = new Date(demoPrazo());
    f.innerHTML = '<span>MODO EXEMPLO · vale até ' + ate.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}) + ' de ' + ate.toLocaleDateString("pt-BR", {day: "2-digit", month: "2-digit"}) + '</span><a href="#" style="color:inherit">Recomeçar</a>';
    const st = document.createElement("style");
    st.textContent = "html{padding-top:34px}.topo:not(main .topo){top:34px}html{background:var(--fundo)}";
    document.head.appendChild(st);
    f.querySelector("a").onclick = e => { e.preventDefault(); try{ localStorage.removeItem(CHAVE); }catch(x){} location.reload(); };
    document.body.prepend(f);
  });
}
