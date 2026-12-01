/* FCOSTA Sites: painel ADM */
$("ver").textContent = FS.versao;
const cfgMsg = k => CFG[k] || MSG_PADRAO[k];
const assinatura = () => CFG.assinatura || CFG.nome || "";
const horario = () => CFG.horario && CFG.horario.dias ? CFG.horario : HORARIO_PADRAO;
const servicos = () => (CFG.servicos || []).filter(s => s.ativo !== false && s.nome);

async function salvarCfg(parcial, idMsg){
  try{ CFG = await adm("fs_config_salvar", {p_config: parcial}); aplicarTema(CFG); montarApp(CFG, SLUG, "painel");
    if(idMsg) msg(idMsg, "✅ Salvo! Já aparece no site.", true); return true; }
  catch(e){ if(idMsg && e.codigo !== "sessao" && e.codigo !== "vencido") msg(idMsg, e.codigo === "grande" ? "A foto ficou grande demais. Tente outra." : "Não foi possível salvar. Confira a internet."); return false; }
}

/* ================= ENTRAR / ATIVAR ================= */
window.semSessao = () => { INFO = null; telaEntrar(); };
window.planoVencido = async () => { try{ INFO = await adm("fs_info"); }catch(e){} mostrarVencido(); };

function modoFora(tela){
  history.replaceState({t: tela}, "");
  window.onpopstate = e => mostrar((e.state && e.state.t) || tela);
  mostrar(tela);
}
async function telaEntrar(){
  $("campoSlug").hidden = !!SLUG; $("eSlug").value = SLUG || "";
  desenharTopo($("topoEntrar"), SLUG ? "Painel do dono" : "");
  modoFora("entrar");
  if(SLUG){ try{ const d = await rpc("fs_publico", {p_slug: SLUG});
    if(d){ CFG = d.config || {}; aplicarTema(CFG); desenharTopo($("topoEntrar"), "Painel do dono"); montarApp(CFG, SLUG, "painel"); }
    else { SLUG = ""; ls.set("fs-slug", null); $("campoSlug").hidden = false; $("eSlug").value = ""; } }catch(e){} }
}
$("fEntrar").onsubmit = async e => {
  e.preventDefault(); msg("eMsg", "");
  const s = ($("eSlug").value || SLUG).toLowerCase().trim(), senha = $("eSenha").value;
  if(!s){ msg("eMsg", "Digite o código do seu negócio."); return; }
  if(!senha){ msg("eMsg", "Digite a senha."); return; }
  try{
    const t = await rpc("fs_entrar", {p_slug: s, p_senha: senha});
    if(!t){ msg("eMsg", "Senha errada. Tente de novo ou toque em \"Esqueci a senha\"."); return; }
    SLUG = s; ls.set("fs-slug", s); TOKEN = t; ls.set(tokKey(s), t); $("eSenha").value = ""; abrirPainel();
  }catch(err){ msg("eMsg", err.codigo === "bloqueado" ? "Muitas tentativas erradas. Espere 15 minutos." : "Sem internet. Tente de novo."); }
};
$("irAtivar").onclick = () => ir("ativar");
$("irEsqueci").onclick = async () => {
  const s = ($("eSlug").value || SLUG).toLowerCase().trim();
  if(!s){ msg("eMsg", "Digite primeiro o código do seu negócio."); return; }
  SLUG = s; ir("esqueci"); $("qDica").textContent = "";
  try{ const d = await rpc("fs_dica", {p_slug: s}); $("qDica").textContent = d ? "Dica: " + d : ""; }catch(e){}
};
$("qZap").onclick = () => abrirZap(FS.zapFcosta, `Olá, Sérgio! Esqueci a senha do painel (${SLUG}).`);
$("fAtivar").onsubmit = async e => {
  e.preventDefault(); msg("aMsg", "");
  const cod = $("aCod").value.trim(), a = $("aS1").value, b = $("aS2").value, rec = $("aRec").value.trim();
  if(!cod) return msg("aMsg", "Digite o código de ativação.");
  if(a.length < 4) return msg("aMsg", "A senha precisa ter pelo menos 4 letras ou números.");
  if(a !== b) return msg("aMsg", "As duas senhas estão diferentes.");
  if(rec.length < 4) return msg("aMsg", "A palavra secreta precisa ter pelo menos 4 letras.");
  try{
    const r = await rpc("fs_ativar", {p_codigo: cod, p_senha: a, p_rec: rec, p_dica: $("aDica").value.trim()});
    if(r.erro) return msg("aMsg", "Código errado ou já usado. Confira e tente de novo.");
    SLUG = r.slug; ls.set("fs-slug", SLUG); TOKEN = r.token; ls.set(tokKey(SLUG), TOKEN);
    ["aCod","aS1","aS2","aRec","aDica"].forEach(i => $(i).value = "");
    history.replaceState(null, "", "./?n=" + encodeURIComponent(SLUG)); abrirPainel();
  }catch(err){ msg("aMsg", err.codigo === "ja_ativado" ? "Este código já foi ativado. Volte e entre com a senha."
    : err.codigo === "bloqueado" ? "Muitas tentativas erradas. Espere 15 minutos." : "Sem internet. Tente de novo."); }
};
$("fEsqueci").onsubmit = async e => {
  e.preventDefault(); msg("qMsg", "");
  const a = $("qS1").value, b = $("qS2").value;
  if(a.length < 4) return msg("qMsg", "A senha precisa ter pelo menos 4 letras ou números.");
  if(a !== b) return msg("qMsg", "As duas senhas estão diferentes.");
  try{
    const r = await rpc("fs_nova_senha", {p_slug: SLUG, p_rec: $("qRec").value, p_senha: a});
    if(r.erro) return msg("qMsg", "Palavra secreta errada.");
    TOKEN = r.token; ls.set("fs-slug", SLUG); ls.set(tokKey(SLUG), TOKEN); ["qRec","qS1","qS2"].forEach(i => $(i).value = ""); abrirPainel();
  }catch(err){ msg("qMsg", err.codigo === "bloqueado" ? "Muitas tentativas erradas. Espere 15 minutos." : "Sem internet. Tente de novo."); }
};

/* ================= PLANO VENCIDO ================= */
function mostrarVencido(){
  if(INFO){ CFG = INFO.config || {}; aplicarTema(CFG); }
  desenharTopo($("topoVencido"), "");
  $("vTxt").textContent = INFO ? textoValidade(INFO.validade) + ". Para continuar usando, digite o código de renovação ou fale com a FCOSTA." : "";
  modoFora("vencido");
}
async function renovar(idCod, idMsg){
  const cod = $(idCod).value.trim(); if(!cod) return msg(idMsg, "Digite o código.");
  try{ const r = await rpc("fs_renovar", {p_codigo: cod});
    if(r.erro) return msg(idMsg, "Código errado ou já usado.");
    $(idCod).value = ""; msg(idMsg, "✅ Renovado! " + textoValidade(r.validade), true); return true;
  }catch(e){ msg(idMsg, e.codigo === "bloqueado" ? "Muitas tentativas erradas. Espere 15 minutos." : "Sem internet. Tente de novo."); }
}
$("vRenovar").onclick = async () => { if(await renovar("vCod", "vMsg")) setTimeout(abrirPainel, 1200); };
$("vZap").onclick = () => abrirZap(FS.zapFcosta, `Olá, Sérgio! Quero renovar o plano do ${CFG.nome || SLUG} (${SLUG}).`);
$("vSair").onclick = sairPainel;

/* ================= ABRIR O PAINEL ================= */
async function abrirPainel(){
  $("carregando").hidden = false;
  try{ INFO = await adm("fs_info"); }
  catch(e){ $("carregando").hidden = true; if(e.codigo !== "sessao"){ telaEntrar(); msg("eMsg", "Sem internet. Tente de novo."); } return; }
  $("carregando").hidden = true;
  CFG = INFO.config || {}; aplicarTema(CFG); montarApp(CFG, SLUG, "painel");
  document.title = (CFG.nome_curto || CFG.nome || "Painel") + " ADM";
  if(INFO.vencido) return mostrarVencido();
  prenderVoltar("inicio"); mostrar("inicio");
}
avisoSair = () => msg("iMsg", "Para sair, toque em \"Sair do app\".", true);

/* menu de baixo: aparece nas telas de dentro do painel */
const SEM_MENU = ["entrar", "ativar", "esqueci", "vencido"];
const _mostrar = mostrar;
mostrar = function(id){
  _mostrar(id);
  const t = $("tabbar"); if(!t) return;
  t.hidden = SEM_MENU.includes(id) || !INFO;
  document.body.classList.toggle("com-menu", !t.hidden);
  const raiz = {a_nome: "ajustes", a_cores: "ajustes", a_contato: "ajustes", a_horario: "ajustes", a_servicos: "ajustes", a_mensagens: "ajustes", a_pix: "ajustes", a_plano: "ajustes", a_senha: "ajustes"}[id] || id;
  t.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.t === raiz));
};
function saudacao(){ const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; }
async function resumoInicio(){
  const hj = hojeIso();
  try{
    const [ag, cx] = await Promise.all([adm("fs_agenda_dia", {p_data: hj}), adm("fs_caixa", {p_de: hj, p_ate: hj})]);
    const agora = new Date().toTimeString().slice(0, 5);
    const falta = ag.filter(a => !a.feito), prox = falta.find(a => a.hora >= agora) || falta[0];
    $("rsHoje").textContent = ag.length; $("rsHojeTxt").textContent = ag.length === 1 ? "agendado" : "agendados";
    $("rsProx").textContent = prox ? prox.hora : "–"; $("rsProxTxt").textContent = prox ? prox.nome.split(" ")[0] : "ninguém";
    $("rsCaixa").textContent = brl(cx.entradas.reduce((s, x) => s + Number(x.valor || 0), 0)).replace(",00", "");
    $("proximos").innerHTML = falta.length ? falta.slice(0, 3).map(a => `<button class="pi" data-ir="agendados"><span class="h">${esc(a.hora)}</span><span class="n"><b>${esc(a.nome)}</b><small>${esc(a.servico || "")}</small></span><span class="v">${Number(a.preco) > 0 ? brl(a.preco) : ""}</span></button>`).join("")
      : `<div class="vazio">${ag.length ? "Todos de hoje já foram atendidos. 🎉" : "Ninguém agendado para hoje ainda."}</div>`;
  }catch(e){ $("proximos").innerHTML = `<div class="vazio">Sem internet para mostrar a agenda.</div>`; }
}

TELAS.inicio = () => {
  desenharTopo($("topoInicio"), saudacao() + " · " + new Date().toLocaleDateString("pt-BR", {weekday: "long", day: "2-digit", month: "2-digit"}));
  resumoInicio();
  const f = $("faixaPlano"), v = INFO && INFO.validade;
  const dias = v ? Math.ceil((new Date(v) - new Date()) / 864e5) : 999;
  f.hidden = dias > 7; f.className = "faixa alerta";
  f.innerHTML = `⭐ ${esc(PLANOS[INFO.plano] || "")}: ${esc(textoValidade(v))}. <a href="#" id="faixaRenovar">Renovar</a>`;
  const fr = $("faixaRenovar"); if(fr) fr.onclick = e => { e.preventDefault(); ir("a_plano"); };
  $("faixaComece").hidden = !!(CFG.whatsapp && (CFG.servicos || []).length);
  $("verSite").href = linkSite(); $("btnLoja").href = "loja.html?n=" + encodeURIComponent(SLUG); $("btnProdutos").href = "loja.html?n=" + encodeURIComponent(SLUG) + "#produtos";
  $("instPainel").hidden = jaInstalado();
};
document.addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if(b){ e.preventDefault(); ir(b.dataset.ir); } });
$("mandarSite").onclick = () => abrirZap("", preencher(cfgMsg("msg_convite"), {link: linkSite(), assinatura: assinatura()}));
$("instPainel").onclick = () => instalarApp(p => { $("passos").innerHTML = p.map(x => `<li>${x}</li>`).join(""); $("modal").classList.add("on"); });
$("ajInstalar").onclick = () => $("instPainel").onclick();
$("ajFcosta").onclick = () => abrirZap(FS.zapFcosta, `Olá, Sérgio! Preciso de ajuda com o meu painel (${CFG.nome || SLUG} - ${SLUG}).`);
$("fecharModal").onclick = () => $("modal").classList.remove("on");
$("sairApp").onclick = () => {
  window.onpopstate = null; window.close();
  setTimeout(() => { msg("iMsg", "Agora toque no botão Voltar do celular para sair.", true); history.back();
    setTimeout(() => { if(telaAtual === "inicio" && INFO){ prenderVoltar("inicio"); msg("iMsg", ""); } }, 8000); }, 300);
};
function sairPainel(){ if(TOKEN) rpc("fs_sair", {p_token: TOKEN}).catch(() => {}); TOKEN = null; ls.set(tokKey(SLUG), null); INFO = null; telaEntrar(); }
$("sairPainel").onclick = e => doisToques(e.currentTarget, sairPainel, "Toque de novo para sair do painel");

/* ================= AGENDAR ================= */
let editId = null, ultimoAg = null;
function horasDoDia(iso){
  const h = horario(), d = h.dias[dataDe(iso).getDay()], passo = Number(h.intervalo) || 30, lista = [];
  if(!d || !d.aberto) return lista;
  const m = t => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
  for(let x = m(d.abre); x < m(d.fecha); x += passo) lista.push(`${pad(Math.floor(x / 60))}:${pad(x % 60)}`);
  return lista;
}
async function montarHoras(manter){
  const iso = $("gData").value || hojeIso(), sel = $("gHora"), antes = manter || sel.value;
  let ocupadas = [];
  try{ ocupadas = (await adm("fs_agenda_dia", {p_data: iso})).filter(a => a.id !== editId).map(a => a.hora); }catch(e){}
  const hs = horasDoDia(iso);
  sel.innerHTML = (hs.length ? "" : `<option value="">Fechado neste dia</option>`)
    + hs.map(h => `<option value="${h}"${ocupadas.includes(h) ? " disabled" : ""}>${h}${ocupadas.includes(h) ? " (ocupado)" : ""}</option>`).join("")
    + `<option value="outro">Outro horário…</option>`;
  if(antes && [...sel.options].some(o => o.value === antes && !o.disabled)) sel.value = antes;
  else if(antes && antes !== "outro"){ sel.value = "outro"; $("gHoraLivre").value = antes; }
  else { const livre = [...sel.options].find(o => !o.disabled && o.value && o.value !== "outro"); if(livre) sel.value = livre.value; }
  $("gHoraLivre").hidden = sel.value !== "outro";
}
function montarServicos(atual){
  const ss = servicos();
  $("gServ").innerHTML = `<option value="">Escolha o serviço</option>` + ss.map((s, i) => `<option value="${i}">${esc(s.nome)}${Number(s.preco) > 0 ? " · " + brl(s.preco) : ""}</option>`).join("") + `<option value="outro">Outro…</option>`;
  if(atual){ const i = ss.findIndex(s => s.nome === atual); $("gServ").value = i >= 0 ? String(i) : "outro"; if(i < 0) $("gServLivre").value = atual; }
  $("gServLivre").hidden = $("gServ").value !== "outro";
}
function abrirAgendar(a){
  editId = a ? a.id : null; ultimoAg = null;
  $("agTit").textContent = a ? "Mudar agendamento" : "Agendar";
  $("fAgendar").hidden = false; $("gDepois").hidden = true; msg("gMsg", "");
  $("gNome").value = a ? a.nome : ""; $("gFone").value = a ? (a.fone || "") : "";
  $("gData").value = a ? a.data : ($("dData").value && telaAnterior === "agendados" ? $("dData").value : hojeIso());
  $("gServLivre").value = ""; montarServicos(a && a.servico);
  $("gValor").value = a && a.preco != null ? String(a.preco).replace(".", ",") : "";
  montarHoras(a && a.hora);
}
let agPronto = false;   /* true quando "Mudar" já preencheu a tela */
TELAS.agendar = () => { if(agPronto){ agPronto = false; return; } abrirAgendar(null); };
$("gData").onchange = () => montarHoras();
$("gHora").onchange = () => { $("gHoraLivre").hidden = $("gHora").value !== "outro"; };
$("gServ").onchange = () => {
  const v = $("gServ").value; $("gServLivre").hidden = v !== "outro";
  const s = servicos()[Number(v)]; if(v !== "" && v !== "outro" && s) $("gValor").value = Number(s.preco) > 0 ? String(s.preco).replace(".", ",") : "";
};
function msgConfirma(a){
  return preencher(cfgMsg("msg_confirma"), {nome: a.nome.split(" ")[0], dia: fmtDia(a.data), hora: a.hora, servico: a.servico || "",
    valor: a.preco ? brl(a.preco) : "", endereco: CFG.endereco || "", assinatura: assinatura()}).replace(/\n📍 \n/, "\n");
}
$("fAgendar").onsubmit = async e => {
  e.preventDefault(); msg("gMsg", "");
  const nome = $("gNome").value.trim(), data = $("gData").value, hv = $("gHora").value;
  const hora = hv === "outro" ? $("gHoraLivre").value : hv, sv = $("gServ").value;
  const servico = sv === "outro" ? $("gServLivre").value.trim() : (servicos()[Number(sv)] || {}).nome || "";
  if(!nome) return msg("gMsg", "Digite o nome do cliente.");
  if(!data) return msg("gMsg", "Escolha o dia.");
  if(!hora) return msg("gMsg", "Escolha a hora.");
  const a = {nome, fone: $("gFone").value.trim(), data, hora, servico, preco: numero($("gValor").value) || null};
  $("gSalvar").disabled = true;
  try{
    await adm("fs_agenda_salvar", {p_id: editId, p_data: data, p_hora: hora, p_nome: nome, p_fone: a.fone, p_servico: servico, p_preco: a.preco});
    ultimoAg = a; editId = null;
    $("fAgendar").hidden = true; $("gDepois").hidden = false; msg("gMsg", "✅ Salvo na agenda!", true);
    abrirZap(a.fone, msgConfirma(a));
  }catch(err){ if(err.codigo !== "sessao" && err.codigo !== "vencido") msg("gMsg", err.codigo === "ocupado" ? "Esse horário já está ocupado. Escolha outro." : "Não foi possível salvar. Confira a internet."); }
  $("gSalvar").disabled = false;
};
$("gZap").onclick = () => { if(ultimoAg) abrirZap(ultimoAg.fone, msgConfirma(ultimoAg)); };
$("gOutro").onclick = () => abrirAgendar(null);
$("gVer").onclick = () => { $("dData").value = ultimoAg ? ultimoAg.data : hojeIso(); ultimoAg = null; history.replaceState({t: "agendados"}, ""); mostrar("agendados"); };

/* ================= AGENDADOS ================= */
let listaDia = [];
TELAS.agendados = () => { if(!$("dData").value) $("dData").value = hojeIso(); carregarDia(); };
$("dData").onchange = carregarDia;
$("dAnt").onclick = () => { $("dData").value = somaDias($("dData").value || hojeIso(), -1); carregarDia(); };
$("dProx").onclick = () => { $("dData").value = somaDias($("dData").value || hojeIso(), 1); carregarDia(); };
async function carregarDia(){
  const iso = $("dData").value || hojeIso();
  $("dTxt").textContent = (iso === hojeIso() ? "Hoje, " : "") + fmtDia(iso);
  $("dLista").innerHTML = `<p class="dica">Carregando…</p>`;
  try{ listaDia = await adm("fs_agenda_dia", {p_data: iso}); }
  catch(e){ $("dLista").innerHTML = `<p class="dica">Não foi possível abrir a agenda. Confira a internet.</p>`; return; }
  if(!listaDia.length){ $("dLista").innerHTML = `<p class="dica">Ninguém agendado neste dia.</p><button class="b b-d" data-ir="agendar">📅 Agendar</button>`; return; }
  const total = listaDia.filter(a => a.feito).reduce((s, a) => s + Number(a.valor != null ? a.valor : a.preco || 0), 0);
  $("dLista").innerHTML = `<p class="dica">${listaDia.length} agendado(s) · executado: <b>${brl(total)}</b></p>` + listaDia.map(a => `
    <div class="cartao${a.feito ? " feito" : ""}" data-id="${a.id}">
      <div class="l1"><div><div class="hora">${esc(a.hora)}</div><div class="nome">${esc(a.nome)}</div>
        <div class="sub">${esc(a.servico || "")}${a.fone ? " · " + esc(a.fone) : ""}</div></div>
        <div style="width:110px"><label style="margin:0 0 4px;font-size:.85rem">Valor R$</label><input class="vl" inputmode="decimal" value="${a.valor != null ? String(a.valor).replace(".", ",") : a.preco != null ? String(a.preco).replace(".", ",") : ""}" style="padding:8px;font-size:1.05rem"${a.feito ? " disabled" : ""}></div></div>
      <button class="b ${a.feito ? "b-verde" : "b-verm"}" data-ac="feito" style="margin:12px 0 0;flex-direction:column;gap:2px">${a.feito ? "✅ Executado<small style='font-weight:600;font-size:.8rem'>tocar para desfazer</small>" : "🔴 A executar"}</button>
      <div class="acoes">
        <button class="b p b-lar" data-ac="lembrar">⏰ Lembrar no Zap</button>
        <button class="b p b-l" data-ac="editar">✏️ Mudar</button>
        <button class="b p b-l" data-ac="cancelar">🗑️ Desmarcar</button>
      </div></div>`).join("");
}
$("dLista").onclick = async e => {
  const b = e.target.closest("[data-ac]"); if(!b) return;
  const card = b.closest("[data-id]"), a = listaDia.find(x => x.id === card.dataset.id); if(!a) return;
  const ac = b.dataset.ac;
  if(ac === "feito"){
    const fazer = () => adm("fs_agenda_feito", {p_id: a.id, p_feito: !a.feito, p_valor: numero(card.querySelector(".vl").value) || null}).then(carregarDia).catch(() => {});
    if(a.feito) doisToques(b, fazer, "Toque de novo para desfazer"); else { b.disabled = true; fazer(); }
  }
  if(ac === "lembrar") abrirZap(a.fone, preencher(cfgMsg("msg_lembrete"), {nome: a.nome.split(" ")[0], dia: a.data === hojeIso() ? "hoje" : fmtDia(a.data),
    hora: a.hora, servico: a.servico || "", endereco: CFG.endereco || "", assinatura: assinatura(), valor: a.preco ? brl(a.preco) : ""}));
  if(ac === "editar"){ abrirAgendar(a); agPronto = true; ir("agendar"); }
  if(ac === "cancelar") doisToques(b, () => adm("fs_agenda_cancelar", {p_id: a.id}).then(carregarDia).catch(() => {}), "Toque de novo para desmarcar");
};

/* ================= CAIXA (soma pelo dia do atendimento) ================= */
let cxPer = "dia", cxRef = hojeIso();
function cxIntervalo(){
  const d = dataDe(cxRef);
  if(cxPer === "dia") return [cxRef, cxRef, fmtDia(cxRef)];
  if(cxPer === "semana"){ const ini = somaDias(cxRef, -((d.getDay() + 6) % 7)), fim = somaDias(ini, 6); return [ini, fim, `${fmtCurta(ini)} a ${fmtCurta(fim)}`]; }
  const ini = isoDe(new Date(d.getFullYear(), d.getMonth(), 1)), fim = isoDe(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return [ini, fim, d.toLocaleDateString("pt-BR", {month: "long", year: "numeric"})];
}
TELAS.caixa = () => carregarCaixa();
document.querySelectorAll("[data-per]").forEach(b => b.onclick = () => { cxPer = b.dataset.per; cxRef = hojeIso(); carregarCaixa(); });
$("cxAnt").onclick = () => { andarCx(-1); };
$("cxProx").onclick = () => { andarCx(1); };
function andarCx(n){
  if(cxPer === "dia") cxRef = somaDias(cxRef, n);
  else if(cxPer === "semana") cxRef = somaDias(cxRef, 7 * n);
  else { const d = dataDe(cxRef); cxRef = isoDe(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
  carregarCaixa();
}
let cxVez = 0;
async function carregarCaixa(){
  const vez = ++cxVez;
  document.querySelectorAll("[data-per]").forEach(b => b.className = "b p " + (b.dataset.per === cxPer ? "b-d" : "b-l"));
  const [de, ate, tit] = cxIntervalo(); $("cxTit").textContent = tit;
  $("cxKpis").innerHTML = `<p class="dica">Carregando…</p>`; $("cxEnt").innerHTML = ""; $("cxSai").innerHTML = "";
  let d; try{ d = await adm("fs_caixa", {p_de: de, p_ate: ate}); }catch(e){ $("cxKpis").innerHTML = `<p class="dica">Sem internet.</p>`; return; }
  if(vez !== cxVez) return;
  const ent = d.entradas.reduce((s, x) => s + Number(x.valor || 0), 0), sai = d.saidas.reduce((s, x) => s + Number(x.valor || 0), 0);
  $("cxKpis").innerHTML = `<div class="kpi"><small>Entrou</small><b class="entra">${brl(ent)}</b></div><div class="kpi"><small>Saiu</small><b class="sai">${brl(sai)}</b></div>
    <div class="kpi tot"><small>Sobrou</small><b>${brl(ent - sai)}</b> <small>${d.entradas.length} atendimento(s)</small></div>`;
  const varios = de !== ate;
  $("cxEnt").innerHTML = d.entradas.length ? d.entradas.map(x => `<div class="linha"><span>${varios ? fmtCurta(x.data) + " " : ""}${esc(x.hora)} · ${esc(x.nome)}<br><small class="dica">${esc(x.servico || "")}</small></span><span class="v entra">${brl(x.valor)}</span></div>`).join("") : `<p class="dica">Nenhuma entrada.</p>`;
  $("cxSai").innerHTML = d.saidas.length ? d.saidas.map(x => `<div class="linha"><span>${varios ? fmtCurta(x.data) + " · " : ""}${esc(x.descricao || "Saída")}<br><button class="b p b-l" data-sai="${x.id}" style="width:auto;margin-top:6px;padding:6px 12px">🗑️ Excluir</button></span><span class="v sai">${brl(x.valor)}</span></div>`).join("") : `<p class="dica">Nenhuma saída.</p>`;
}
$("cxSai").onclick = e => { const b = e.target.closest("[data-sai]"); if(b) doisToques(b, () => adm("fs_saida_cancelar", {p_id: b.dataset.sai}).then(carregarCaixa).catch(() => {}), "Toque de novo"); };
$("sSalvar").onclick = async () => {
  const v = numero($("sValor").value); if(!(v > 0)) return msg("sMsg", "Digite o valor.");
  const data = cxPer === "dia" ? cxRef : hojeIso();
  try{ await adm("fs_saida_salvar", {p_data: data, p_descricao: $("sDesc").value.trim() || "Saída", p_valor: v});
    $("sDesc").value = ""; $("sValor").value = ""; msg("sMsg", "✅ Saída lançada.", true); carregarCaixa(); }
  catch(e){ msg("sMsg", "Não foi possível lançar. Confira a internet."); }
};

/* ================= POSTAR: AVISOS, FOTOS, VÍDEOS ================= */
TELAS.avisos = () => {
  const l = CFG.avisos || [];
  $("avLista").innerHTML = l.length ? l.map((a, i) => `<div class="cartao"><p style="white-space:pre-line">${esc(a.texto)}</p><small class="dica">${a.data ? fmtCurta(a.data) : ""}</small>
    <div class="acoes"><button class="b p b-l" data-av="${i}">🗑️ Tirar do site</button></div></div>`).join("") : `<p class="dica">Nenhum aviso no site.</p>`;
};
$("avPostar").onclick = async () => {
  const t = $("avTxt").value.trim(); if(!t) return msg("avMsg", "Escreva o aviso.");
  if(await salvarCfg({avisos: [{texto: t, data: hojeIso()}, ...(CFG.avisos || [])].slice(0, 10)}, "avMsg")){ $("avTxt").value = ""; TELAS.avisos(); }
};
$("avLista").onclick = e => { const b = e.target.closest("[data-av]"); if(b) doisToques(b, async () => {
  const l = [...(CFG.avisos || [])]; l.splice(Number(b.dataset.av), 1); await salvarCfg({avisos: l}, "avMsg"); TELAS.avisos(); }, "Toque de novo"); };

let midia = [];
async function carregarMidia(){ try{ const d = await rpc("fs_publico", {p_slug: SLUG}); midia = d.midia || []; }catch(e){ midia = []; } }
TELAS.fotos = async () => {
  $("ftLista").innerHTML = `<p class="dica">Carregando…</p>`; await carregarMidia();
  const f = midia.filter(m => m.tipo === "foto");
  $("ftLista").innerHTML = f.length ? f.map(m => `<div><img src="${m.url}" alt=""><button data-md="${m.id}">✕</button></div>`).join("") : `<p class="dica" style="grid-column:1/-1">Nenhuma foto no site.</p>`;
};
$("ftArq").onchange = async e => {
  const arqs = [...e.target.files]; e.target.value = ""; if(!arqs.length) return;
  let ok = 0;
  for(const [i, a] of arqs.entries()){
    msg("ftMsg", `Mandando foto ${i + 1} de ${arqs.length}…`, true);
    try{ const url = await comprimirFoto(a, 1000); await adm("fs_midia_add", {p_tipo: "foto", p_url: url, p_legenda: ""}); ok++; }catch(err){}
  }
  msg("ftMsg", ok === arqs.length ? `✅ ${ok} foto(s) no site!` : `Foram ${ok} de ${arqs.length}. Tente de novo as que faltaram.`, ok === arqs.length);
  TELAS.fotos();
};
$("ftLista").onclick = e => { const b = e.target.closest("[data-md]"); if(b) doisToques(b, () => adm("fs_midia_del", {p_id: b.dataset.md}).then(TELAS.fotos).catch(() => {}), "Apagar?"); };
TELAS.videos = async () => {
  await carregarMidia(); const v = midia.filter(m => m.tipo === "video");
  $("vdLista").innerHTML = v.length ? v.map(m => `<div class="cartao"><img src="https://i.ytimg.com/vi/${idYoutube(m.url)}/hqdefault.jpg" alt="" style="width:100%;border-radius:10px">
    <div class="acoes"><button class="b p b-l" data-md="${m.id}">🗑️ Tirar do site</button></div></div>`).join("") : `<p class="dica">Nenhum vídeo no site.</p>`;
};
$("vdPostar").onclick = async () => {
  const u = $("vdLink").value.trim(); if(!idYoutube(u)) return msg("vdMsg", "Esse link não é de um vídeo do YouTube.");
  try{ await adm("fs_midia_add", {p_tipo: "video", p_url: u, p_legenda: ""}); $("vdLink").value = ""; msg("vdMsg", "✅ Vídeo no site!", true); TELAS.videos(); }
  catch(e){ msg("vdMsg", "Não foi possível postar. Confira a internet."); }
};
$("vdLista").onclick = e => { const b = e.target.closest("[data-md]"); if(b) doisToques(b, () => adm("fs_midia_del", {p_id: b.dataset.md}).then(TELAS.videos).catch(() => {}), "Toque de novo"); };

/* ================= AJUSTES ================= */
let logoNova, capaNova;   /* undefined = sem mudança; "" = tirar */
TELAS.a_nome = () => {
  logoNova = undefined; capaNova = undefined; msg("nMsg", ""); verCapa(CFG.capa);
  $("nNome").value = CFG.nome || ""; $("nCurto").value = CFG.nome_curto || ""; $("nSlogan").value = CFG.slogan || "";
  $("nBotao").value = CFG.botao_texto || ""; $("nSobre").value = CFG.sobre || ""; verLogo(CFG.logo);
  $("nRamo").innerHTML = `<option value="">Escolha...</option>` + Object.entries(RAMOS).map(([k, r]) => `<option value="${k}">${r.nome}</option>`).join("");
  $("nRamo").value = CFG.ramo || ""; $("nRegistro").value = CFG.registro || "";
  const r = ramoDe(CFG); $("nSlogan").placeholder = (r && r.slogan) || "ex.: Seu estilo, nossa arte"; $("nBotao").placeholder = (r && r.botao) || "Agende seu horário";
};
function verLogo(src){ $("nLogoVer").src = src || ""; $("nLogoVer").hidden = !src; $("nSemLogo").hidden = !!src; }
$("nLogo").onchange = async e => { const a = e.target.files[0]; e.target.value = ""; if(!a) return;
  try{ logoNova = await comprimirFoto(a, 512, true); if(logoNova.length > 400000) logoNova = await comprimirFoto(a, 320, true); verLogo(logoNova); }catch(err){ msg("nMsg", "Não consegui abrir essa imagem."); } };
$("nTirarLogo").onclick = () => { logoNova = ""; verLogo(""); };
function verCapa(src){ $("nCapaVer").src = src || ""; $("nCapaVer").hidden = !src; $("nSemCapa").hidden = !!src; }
$("nCapa").onchange = async e => { const a = e.target.files[0]; e.target.value = ""; if(!a) return;
  try{ capaNova = await comprimirFoto(a, 1600); if(capaNova.length > 900000) capaNova = await comprimirFoto(a, 1100); verCapa(capaNova); }catch(err){ msg("nMsg", "Não consegui abrir essa imagem."); } };
$("nTirarCapa").onclick = () => { capaNova = ""; verCapa(""); };
$("nSalvar").onclick = () => {
  const nome = $("nNome").value.trim(); if(!nome) return msg("nMsg", "Digite o nome do negócio.");
  const p = {nome, nome_curto: $("nCurto").value.trim() || nome.slice(0, 14), slogan: $("nSlogan").value.trim(), botao_texto: $("nBotao").value.trim(), sobre: $("nSobre").value.trim(),
    ramo: $("nRamo").value, registro: $("nRegistro").value.trim()};
  /* ramo novo: coloca as cores, o estilo de letra e a lista de serviços do ramo (tudo continua editável) */
  const r = RAMOS[p.ramo], novoRamo = r && p.ramo !== (CFG.ramo || "");
  if(novoRamo){
    Object.assign(p, {cores: Object.assign({}, r.cores), fonte: r.fonte});
    if(!(CFG.servicos || []).length && r.servicos.length){ p.servicos = listaRamo(r); if(r.semPreco) p.esconder_precos = true; }
  }
  if(logoNova !== undefined) p.logo = logoNova;
  if(capaNova !== undefined) p.capa = capaNova;
  salvarCfg(p, "nMsg").then(ok => { if(ok){ logoNova = undefined; capaNova = undefined; aplicarTema(CFG);
    if(novoRamo) msg("nMsg", "✅ Salvo! Cores" + (p.servicos ? ", serviços" : "") + " e textos do ramo colocados. Pode mudar em Cores e em Serviços.", true); } });
};

TELAS.a_cores = () => {
  const c = cores(CFG); $("crFundo").value = c.fundo; $("crDest").value = c.destaque; $("crTexto").value = c.texto; $("crFonte").value = CFG.fonte || "forte"; msg("crMsg", "");
  $("crPaletas").innerHTML = PALETAS.map((p, i) => `<button class="paleta" data-pal="${i}" style="background:${p.fundo};color:${p.texto}"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:${p.destaque};vertical-align:middle;margin-right:6px"></span>${p.nome}</button>`).join("");
};
const verCores = () => aplicarTema({cores: {fundo: $("crFundo").value, destaque: $("crDest").value, texto: $("crTexto").value}, fonte: $("crFonte").value});
$("crPaletas").onclick = e => { const b = e.target.closest("[data-pal]"); if(!b) return; const p = PALETAS[b.dataset.pal];
  $("crFundo").value = p.fundo; $("crDest").value = p.destaque; $("crTexto").value = p.texto; verCores(); };
["crFundo","crDest","crTexto","crFonte"].forEach(i => $(i).oninput = verCores);
$("crSalvar").onclick = () => salvarCfg({cores: {fundo: $("crFundo").value, destaque: $("crDest").value, texto: $("crTexto").value}, fonte: $("crFonte").value}, "crMsg");

TELAS.a_contato = () => { $("ctZap").value = CFG.whatsapp || ""; $("ctEnd").value = CFG.endereco || ""; $("ctInsta").value = CFG.instagram || "";
  $("ctAss").value = CFG.assinatura || CFG.nome || ""; msg("ctMsg", ""); };
$("ctSalvar").onclick = () => {
  const z = soNumeros($("ctZap").value); if(z && z.length < 10) return msg("ctMsg", "O WhatsApp precisa ter DDD + número.");
  salvarCfg({whatsapp: z, endereco: $("ctEnd").value.trim(), instagram: $("ctInsta").value.trim(), assinatura: $("ctAss").value.trim()}, "ctMsg");
};

const NOMES_DIA = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
TELAS.a_horario = () => {
  const h = horario(); msg("hrMsg", "");
  $("hrDias").innerHTML = [1,2,3,4,5,6,0].map(i => { const d = h.dias[i] || {aberto: false, abre: "09:00", fecha: "18:00"};
    return `<div class="d" data-d="${i}"><label><input type="checkbox"${d.aberto ? " checked" : ""}> ${NOMES_DIA[i]}</label>
      <input type="time" value="${d.abre}" aria-label="Abre"><input type="time" value="${d.fecha}" aria-label="Fecha"></div>`; }).join("");
  $("hrInt").value = String(h.intervalo || 30);
};
$("hrSalvar").onclick = () => {
  const dias = {}; $("hrDias").querySelectorAll("[data-d]").forEach(r => { const [c, a, f] = r.querySelectorAll("input"); dias[r.dataset.d] = {aberto: c.checked, abre: a.value || "09:00", fecha: f.value || "18:00"}; });
  salvarCfg({horario: {intervalo: Number($("hrInt").value), dias}}, "hrMsg");
};

let servEd = [];
TELAS.a_servicos = () => {
  servEd = JSON.parse(JSON.stringify(CFG.servicos || [])); msg("svMsg", "");
  $("svModelo").innerHTML = Object.keys(MODELOS).map(k => `<option>${k}</option>`).join("");
  if(ramoDe(CFG) && MODELOS[ramoDe(CFG).nome]) $("svModelo").value = ramoDe(CFG).nome;
  $("svEsconde").checked = !!CFG.esconder_precos; desenharServ();
};
function lerServ(){ $("svLista").querySelectorAll("[data-s]").forEach(r => { const s = servEd[r.dataset.s]; const q = n => r.querySelector(`[name=${n}]`).value;
  Object.assign(s, {cat: q("cat").trim(), nome: q("nome").trim(), desc: q("desc").trim(), preco: numero(q("preco")), min: numero(q("min")) || 30}); }); }
function desenharServ(){
  $("svLista").innerHTML = servEd.length ? servEd.map((s, i) => `<div class="serv-ed" data-s="${i}">
    <label>Nome do serviço</label><input name="nome" value="${esc(s.nome)}">
    <label>Descrição (opcional)</label><input name="desc" value="${esc(s.desc || "")}">
    <div class="dois"><div><label>Preço R$</label><input name="preco" inputmode="decimal" value="${s.preco ? String(s.preco).replace(".", ",") : ""}"></div>
      <div><label>Minutos</label><input name="min" inputmode="numeric" value="${s.min || ""}"></div></div>
    <label>Grupo (opcional)</label><input name="cat" value="${esc(s.cat || "")}" placeholder="ex.: Cabelo">
    <div class="acoes"><button class="b p b-l" data-sdel="${i}">🗑️ Excluir</button></div></div>`).join("") : `<p class="dica">Nenhum serviço ainda. Use uma lista pronta ou adicione.</p>`;
}
$("svUsar").onclick = e => doisToques(e.currentTarget, () => { servEd = listaModelo($("svModelo").value); desenharServ(); msg("svMsg", "Lista colocada. Mude o que quiser e toque em SALVAR.", true); }, "Isso troca a lista atual. Toque de novo");
$("svAdd").onclick = () => { lerServ(); servEd.push({cat: "", nome: "", desc: "", preco: 0, min: 30, ativo: true}); desenharServ();
  const ult = $("svLista").lastElementChild; if(ult){ ult.scrollIntoView({behavior: "smooth"}); ult.querySelector("[name=nome]").focus(); } };
$("svLista").onclick = e => { const b = e.target.closest("[data-sdel]"); if(b) doisToques(b, () => { lerServ(); servEd.splice(Number(b.dataset.sdel), 1); desenharServ(); }, "Toque de novo"); };
$("svSalvar").onclick = () => { lerServ(); servEd = servEd.filter(s => s.nome).map(s => Object.assign(s, {ativo: true}));
  salvarCfg({servicos: servEd, esconder_precos: $("svEsconde").checked}, "svMsg").then(() => desenharServ()); };

TELAS.a_mensagens = () => { $("mConf").value = cfgMsg("msg_confirma"); $("mLemb").value = cfgMsg("msg_lembrete"); $("mSite").value = cfgMsg("msg_site"); $("mConv").value = cfgMsg("msg_convite"); msg("mMsg", ""); };
$("mSalvar").onclick = () => salvarCfg({msg_confirma: $("mConf").value, msg_lembrete: $("mLemb").value, msg_site: $("mSite").value, msg_convite: $("mConv").value}, "mMsg");
$("mPadrao").onclick = e => doisToques(e.currentTarget, () => { $("mConf").value = MSG_PADRAO.msg_confirma; $("mLemb").value = MSG_PADRAO.msg_lembrete; $("mSite").value = MSG_PADRAO.msg_site; $("mConv").value = MSG_PADRAO.msg_convite; msg("mMsg", "Agora toque em SALVAR.", true); }, "Toque de novo");

TELAS.a_pix = () => { $("pxChave").value = CFG.pix_chave || ""; $("pxNome").value = CFG.pix_nome || CFG.nome || ""; $("pxCidade").value = CFG.pix_cidade || ""; msg("pxMsg", ""); };
$("pxSalvar").onclick = () => salvarCfg({pix_chave: $("pxChave").value.trim(), pix_nome: $("pxNome").value.trim(), pix_cidade: $("pxCidade").value.trim()}, "pxMsg");

TELAS.a_plano = () => { $("plNome").textContent = "Plano: " + (PLANOS[INFO.plano] || INFO.plano); $("plVal").textContent = textoValidade(INFO.validade); $("plLink").textContent = linkPainel(); msg("plMsg", ""); };
$("plRenovar").onclick = async () => { if(await renovar("plCod", "plMsg")){ try{ INFO = await adm("fs_info"); }catch(e){} TELAS.a_plano(); msg("plMsg", "✅ Renovado!", true); } };
$("plZap").onclick = () => abrirZap(FS.zapFcosta, `Olá, Sérgio! Sobre o plano do ${CFG.nome || SLUG} (${SLUG}).`);

TELAS.a_senha = () => { $("tsS1").value = ""; $("tsS2").value = ""; msg("tsMsg", ""); };
$("tsSalvar").onclick = async () => {
  const a = $("tsS1").value, b = $("tsS2").value;
  if(a.length < 4) return msg("tsMsg", "A senha precisa ter pelo menos 4 letras ou números.");
  if(a !== b) return msg("tsMsg", "As duas senhas estão diferentes.");
  try{ await adm("fs_trocar_senha", {p_senha: a}); msg("tsMsg", "✅ Senha trocada!", true); $("tsS1").value = ""; $("tsS2").value = ""; }
  catch(e){ msg("tsMsg", "Não foi possível trocar. Confira a internet."); }
};

/* ================= COMEÇO ================= */
if(TOKEN) abrirPainel(); else { $("carregando").hidden = true; telaEntrar(); }
