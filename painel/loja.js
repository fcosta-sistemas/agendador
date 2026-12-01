/* FCOSTA Sites: Loja (vendas, fiado, produtos e caixa da loja). Separada do caixa dos serviços. */
let D = {produtos: [], fiados: [], movs: []}, mesRef = hojeIso();
const inicioMes = iso => { const d = dataDe(iso); return isoDe(new Date(d.getFullYear(), d.getMonth(), 1)); };
const fimMes = iso => { const d = dataDe(iso); return isoDe(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const assinatura = () => CFG.assinatura || CFG.nome || "";
const vf = v => String(v).replace(".", ",");
window.semSessao = () => { location.href = "./?n=" + encodeURIComponent(SLUG); };
window.planoVencido = window.semSessao;

async function carregar(de, ate){
  D = await adm("fs_lj_dados", {p_de: de || inicioMes(hojeIso()), p_ate: ate || fimMes(hojeIso())});
  return D;
}
function linkPix(valor, desc){ return BASE + "pix.html?n=" + encodeURIComponent(SLUG) + "&v=" + Number(valor).toFixed(2) + "&d=" + encodeURIComponent(desc || ""); }
function mandarPix(fone, nome, valor, desc, cobranca){
  const pix = CFG.pix_chave ? `\n💠 Para pagar no Pix, toque no link:\n${linkPix(valor, desc)}` : "";
  const ola = nome ? `Olá, ${nome.split(" ")[0]}! ` : "Olá! ";
  const txt = cobranca
    ? `${ola}Tudo bem? 😊\nFicou em aberto ${brl(valor)} (${desc}).${pix}\n\nObrigado!\n— ${assinatura()}`
    : `${ola}Sua compra: ${desc}\nValor: ${brl(valor)}${pix}\n\nObrigado pela preferência!\n— ${assinatura()}`;
  abrirZap(fone, txt);
}

/* ---------- início da loja ---------- */
TELAS.loja = async () => {
  desenharTopo($("topoLoja"), "Loja");
  $("ljResumo").innerHTML = `<p class="dica">Carregando…</p>`;
  try{ await carregar(); }catch(e){ $("ljResumo").innerHTML = `<p class="dica">Sem internet.</p>`; return; }
  const hoje = hojeIso(), movs = D.movs;
  const vendHoje = movs.filter(m => m.tipo === "venda" && m.data === hoje).reduce((s, m) => s + +m.valor, 0);
  const ent = movs.filter(m => m.tipo !== "saida").reduce((s, m) => s + +m.valor, 0), sai = movs.filter(m => m.tipo === "saida").reduce((s, m) => s + +m.valor, 0);
  const aberto = D.fiados.filter(f => !f.pago).reduce((s, f) => s + (+f.valor - +f.abatido), 0);
  $("ljResumo").innerHTML = `<div class="kpi"><small>Vendido hoje</small><b class="entra">${brl(vendHoje)}</b></div>
    <div class="kpi"><small>Fiado em aberto</small><b class="sai">${brl(aberto)}</b></div>
    <div class="kpi tot"><small>Saldo do mês</small><b>${brl(ent - sai)}</b></div>`;
};
avisoSair = () => msg("ljMsg", "Para voltar ao painel, toque em ◀ Voltar ao painel.", true);
document.addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if(b){ e.preventDefault(); ir(b.dataset.ir); } });

/* ---------- vender ---------- */
TELAS.vender = async () => {
  $("vdForm").hidden = false; $("vdDepois").hidden = true; $("vFiadoCampos").hidden = true; msg("vMsg", "");
  ["vDesc","vValor","vNome","vFone"].forEach(i => $(i).value = ""); $("vQtd").value = "1";
  try{ if(!D.produtos.length) await carregar(); }catch(e){}
  $("vProd").innerHTML = `<option value="">Escolha o produto</option>` + D.produtos.map(p => `<option value="${p.id}">${esc(p.nome)} · ${brl(p.preco)} (tem ${+p.estoque})</option>`).join("") + `<option value="outro">Outro (escrever)…</option>`;
  $("vDesc").hidden = true;
};
const prodSel = () => D.produtos.find(p => p.id === $("vProd").value);
function recalc(){ const p = prodSel(), q = Math.max(1, numero($("vQtd").value) || 1); if(p) $("vValor").value = vf((+p.preco * q).toFixed(2)); }
$("vProd").onchange = () => { $("vDesc").hidden = $("vProd").value !== "outro"; recalc(); };
$("vQtd").oninput = recalc;
$("vMenos").onclick = () => { $("vQtd").value = Math.max(1, (numero($("vQtd").value) || 1) - 1); recalc(); };
$("vMais").onclick = () => { $("vQtd").value = (numero($("vQtd").value) || 0) + 1; recalc(); };
let ultimaVenda = null;
async function vender(fiado){
  msg("vMsg", "");
  const p = prodSel(), sel = $("vProd").value, desc = sel === "outro" ? $("vDesc").value.trim() : (p ? p.nome : "");
  const q = Math.max(1, numero($("vQtd").value) || 1), valor = numero($("vValor").value);
  if(!sel) return msg("vMsg", "Escolha o produto.");
  if(sel === "outro" && !desc) return msg("vMsg", "Escreva o que foi vendido.");
  if(!(valor > 0)) return msg("vMsg", "Digite o valor.");
  const nome = $("vNome").value.trim(), fone = $("vFone").value.trim();
  if(fiado && !nome) return msg("vMsg", "Digite o nome do cliente.");
  try{
    await adm("fs_lj_vender", {p_produto: p ? p.id : null, p_descricao: sel === "outro" ? desc : null, p_qtd: q, p_valor: valor, p_fiado: fiado, p_nome: nome, p_fone: fone});
    ultimaVenda = {nome, fone, valor, desc: (q > 1 ? q + "x " : "") + desc, fiado};
    $("vdForm").hidden = true; $("vdDepois").hidden = false;
    $("vOk").textContent = fiado ? `📝 Anotado no fiado de ${nome}: ${brl(valor)}` : `✅ Venda de ${brl(valor)} no caixa da loja!`;
    $("vPix").textContent = fiado ? "📲 Cobrar no Zap (Pix)" : "💠 Mandar Pix no Zap";
    D.produtos = []; carregar().catch(() => {});
  }catch(e){ msg("vMsg", "Não foi possível salvar. Confira a internet."); }
}
$("vPago").onclick = () => vender(false);
$("vFiado").onclick = () => { $("vFiadoCampos").hidden = false; $("vNome").focus(); };
$("vSalvarFiado").onclick = () => vender(true);
$("vPix").onclick = () => { const u = ultimaVenda; if(u) mandarPix(u.fone, u.nome, u.valor, u.desc, u.fiado); };
$("vOutra").onclick = () => TELAS.vender();

/* ---------- fiado ---------- */
TELAS.fiado = async () => {
  $("fLista").innerHTML = `<p class="dica">Carregando…</p>`;
  try{ await carregar(); }catch(e){ $("fLista").innerHTML = `<p class="dica">Sem internet.</p>`; return; }
  const ab = D.fiados.filter(f => !f.pago), pg = D.fiados.filter(f => f.pago);
  $("fTotal").textContent = `Total em aberto: ${brl(ab.reduce((s, f) => s + (+f.valor - +f.abatido), 0))}`;
  $("fLista").innerHTML = ab.length ? ab.map(f => { const falta = +f.valor - +f.abatido; return `<div class="cartao" data-f="${f.id}">
    <div class="nome">${esc(f.nome)}</div><div class="sub">${esc(f.descricao || "")} · ${fmtCurta(f.data)}${f.fone ? " · " + esc(f.fone) : ""}</div>
    <div class="kpis tres" style="margin:10px 0 0"><div class="kpi"><small>Valor</small><b>${brl(f.valor)}</b></div>
      <div class="kpi"><small>Já pagou</small><b class="entra">${brl(f.abatido)}</b></div><div class="kpi"><small>Falta</small><b class="sai">${brl(falta)}</b></div></div>
    ${f.pagamentos.length ? `<p class="dica" style="margin-top:8px">Pagamentos: ${f.pagamentos.map(p => `${fmtCurta(p.data)} ${brl(p.valor)}`).join(" · ")}</p>` : ""}
    <div class="acoes"><button class="b p b-verde" data-ac="tudo">✅ PAGOU TUDO</button><button class="b p b-d" data-ac="parte">💵 PAGOU UMA PARTE</button></div>
    <div class="parte" hidden style="margin-top:10px"><input inputmode="decimal" placeholder="Quanto pagou? R$"><button class="b p b-d" data-ac="abater" style="margin-top:8px;width:100%">Confirmar pagamento</button></div>
    <div class="acoes"><button class="b p b-zap" data-ac="cobrar">📲 Cobrar no Zap (Pix)</button><button class="b p b-l" data-ac="excluir">🗑️ Excluir</button></div></div>`; }).join("")
    : `<p class="dica">Ninguém devendo. 🎉</p>`;
  $("fPagos").innerHTML = pg.length ? pg.map(f => `<div class="linha"><span>${esc(f.nome)}<br><small class="dica">${esc(f.descricao || "")}</small></span><span class="v entra">${brl(f.valor)}</span></div>`).join("") : `<p class="dica">Nenhum.</p>`;
};
$("fLista").onclick = e => {
  const b = e.target.closest("[data-ac]"); if(!b) return;
  const card = b.closest("[data-f]"), f = D.fiados.find(x => x.id === card.dataset.f); if(!f) return;
  const falta = +f.valor - +f.abatido, ac = b.dataset.ac;
  if(ac === "tudo") doisToques(b, () => adm("fs_lj_fiado_abater", {p_id: f.id, p_valor: null}).then(TELAS.fiado).catch(() => {}), `Recebeu ${brl(falta)}? Toque de novo`);
  if(ac === "parte"){ const p = card.querySelector(".parte"); p.hidden = !p.hidden; if(!p.hidden) p.querySelector("input").focus(); }
  if(ac === "abater"){ const v = numero(card.querySelector(".parte input").value); if(!(v > 0)) return;
    b.disabled = true; adm("fs_lj_fiado_abater", {p_id: f.id, p_valor: Math.min(v, falta)}).then(TELAS.fiado).catch(() => { b.disabled = false; }); }
  if(ac === "cobrar") mandarPix(f.fone, f.nome, falta, f.descricao || "compra", true);
  if(ac === "excluir") doisToques(b, () => adm("fs_lj_fiado_excluir", {p_id: f.id}).then(TELAS.fiado).catch(() => {}), "Excluir? Toque de novo");
};

/* ---------- produtos ---------- */
let pEdit = null;
TELAS.produtos = async () => {
  $("pForm").hidden = true; $("pNovo").hidden = false;
  $("pLista").innerHTML = `<p class="dica">Carregando…</p>`;
  try{ await carregar(); }catch(e){ $("pLista").innerHTML = `<p class="dica">Sem internet.</p>`; return; }
  $("pLista").innerHTML = D.produtos.length ? D.produtos.map(p => `<div class="cartao" data-p="${p.id}">
    <div class="l1"><div><div class="nome">${esc(p.nome)}</div><div class="sub">Custo ${brl(p.custo)} · Venda <b>${brl(p.preco)}</b></div></div>
    <div style="text-align:right"><small class="dica">Estoque</small><div class="hora" style="${+p.estoque <= 0 ? "color:var(--vermelho)" : ""}">${+p.estoque}</div></div></div>
    <div class="acoes"><button class="b p b-verde" data-ac="chegou">📦 Chegou</button><button class="b p b-l" data-ac="editar">✏️ Editar</button><button class="b p b-l" data-ac="excluir">🗑️ Excluir</button></div>
    <div class="chegou cartao" hidden style="margin-top:10px"><label style="margin-top:0">Quantos chegaram?</label><input class="q" inputmode="numeric">
      <label>Quanto pagou por tudo? (opcional, sai do caixa)</label><input class="v" inputmode="decimal">
      <button class="b p b-verde" data-ac="somar" style="margin-top:10px;width:100%">Somar no estoque</button></div></div>`).join("")
    : `<p class="dica">Nenhum produto ainda.</p>`;
};
function abrirForm(p){ pEdit = p ? p.id : null; $("pTit").textContent = p ? "Editar produto" : "Novo produto";
  $("pNome").value = p ? p.nome : ""; $("pCusto").value = p ? vf(p.custo) : ""; $("pPreco").value = p ? vf(p.preco) : ""; $("pEst").value = p ? +p.estoque : "";
  $("pForm").hidden = false; $("pNovo").hidden = true; msg("pMsg", ""); $("pForm").scrollIntoView({behavior: "smooth"}); $("pNome").focus(); }
$("pNovo").onclick = () => abrirForm(null);
$("pCancelar").onclick = () => { $("pForm").hidden = true; $("pNovo").hidden = false; };
$("pSalvar").onclick = async () => {
  const nome = $("pNome").value.trim(); if(!nome) return msg("pMsg", "Digite o nome do produto.");
  try{ await adm("fs_lj_produto_salvar", {p_id: pEdit, p_nome: nome, p_custo: numero($("pCusto").value), p_preco: numero($("pPreco").value), p_estoque: numero($("pEst").value)});
    TELAS.produtos(); }catch(e){ msg("pMsg", "Não foi possível salvar. Confira a internet."); }
};
$("pLista").onclick = e => {
  const b = e.target.closest("[data-ac]"); if(!b) return;
  const card = b.closest("[data-p]"), p = D.produtos.find(x => x.id === card.dataset.p); if(!p) return;
  const ac = b.dataset.ac;
  if(ac === "editar") abrirForm(p);
  if(ac === "excluir") doisToques(b, () => adm("fs_lj_produto_excluir", {p_id: p.id}).then(TELAS.produtos).catch(() => {}), "Excluir? Toque de novo");
  if(ac === "chegou"){ const c = card.querySelector(".chegou"); c.hidden = !c.hidden; if(!c.hidden) c.querySelector(".q").focus(); }
  if(ac === "somar"){ const q = numero(card.querySelector(".q").value); if(!(q > 0)) return;
    b.disabled = true; adm("fs_lj_chegou", {p_id: p.id, p_qtd: q, p_valor: numero(card.querySelector(".v").value)}).then(TELAS.produtos).catch(() => { b.disabled = false; }); }
};

/* ---------- caixa da loja ---------- */
TELAS.caixa = () => carregarCaixa();
$("cAnt").onclick = () => { const d = dataDe(mesRef); mesRef = isoDe(new Date(d.getFullYear(), d.getMonth() - 1, 1)); carregarCaixa(); };
$("cProx").onclick = () => { const d = dataDe(mesRef); mesRef = isoDe(new Date(d.getFullYear(), d.getMonth() + 1, 1)); carregarCaixa(); };
let cVez = 0;
async function carregarCaixa(){
  const vez = ++cVez;
  $("cTit").textContent = dataDe(mesRef).toLocaleDateString("pt-BR", {month: "long", year: "numeric"});
  $("cKpis").innerHTML = `<p class="dica">Carregando…</p>`; $("cLista").innerHTML = "";
  let d; try{ d = await adm("fs_lj_dados", {p_de: inicioMes(mesRef), p_ate: fimMes(mesRef)}); }catch(e){ $("cKpis").innerHTML = `<p class="dica">Sem internet.</p>`; return; }
  if(vez !== cVez) return;
  const soma = t => d.movs.filter(m => t.includes(m.tipo)).reduce((s, m) => s + +m.valor, 0);
  const vend = soma(["venda"]), ent = soma(["entrada"]), sai = soma(["saida"]);
  const lucro = d.movs.filter(m => m.tipo === "venda" && m.produto_id).reduce((s, m) => { const p = d.produtos.find(x => x.id === m.produto_id); return s + (p ? +p.custo * (+m.qtd || 1) : 0); }, 0);
  $("cKpis").innerHTML = `<div class="kpi"><small>Vendas</small><b class="entra">${brl(vend)}</b></div><div class="kpi"><small>Outras entradas</small><b class="entra">${brl(ent)}</b></div>
    <div class="kpi"><small>Saídas</small><b class="sai">${brl(sai)}</b></div><div class="kpi"><small>Lucro das vendas (aprox.)</small><b>${brl(vend - lucro)}</b></div>
    <div class="kpi tot"><small>Saldo do mês</small><b>${brl(vend + ent - sai)}</b></div>`;
  $("cLista").innerHTML = d.movs.length ? d.movs.map(m => `<div class="linha"><span>${fmtCurta(m.data)} · ${esc(m.descricao || m.tipo)}<br>
      <button class="b p b-l" data-mv="${m.id}" style="width:auto;margin-top:6px;padding:6px 12px">🗑️ Cancelar</button></span>
      <span class="v ${m.tipo === "saida" ? "sai" : "entra"}">${m.tipo === "saida" ? "−" : "+"} ${brl(m.valor)}</span></div>`).join("") : `<p class="dica">Nada neste mês.</p>`;
}
$("cLista").onclick = e => { const b = e.target.closest("[data-mv]"); if(b) doisToques(b, () => adm("fs_lj_mov_cancelar", {p_id: b.dataset.mv}).then(carregarCaixa).catch(() => {}), "Cancelar? Toque de novo"); };
async function lancar(tipo){
  const v = numero($("cValor").value); if(!(v > 0)) return msg("cMsg", "Digite o valor.");
  try{ await adm("fs_lj_mov_add", {p_tipo: tipo, p_descricao: $("cDesc").value.trim() || (tipo === "saida" ? "Saída" : "Entrada"), p_valor: v, p_data: null});
    $("cDesc").value = ""; $("cValor").value = ""; msg("cMsg", "✅ Lançado.", true); mesRef = hojeIso(); carregarCaixa(); }
  catch(e){ msg("cMsg", "Não foi possível lançar. Confira a internet."); }
}
$("cEntrada").onclick = () => lancar("entrada");
$("cSaida").onclick = () => lancar("saida");

/* ---------- começo ---------- */
(async () => {
  $("voltarPainel").href = "./?n=" + encodeURIComponent(SLUG);
  if(!SLUG || !TOKEN){ window.semSessao(); return; }
  try{ INFO = await adm("fs_info"); }catch(e){ return; }
  if(INFO.vencido){ window.semSessao(); return; }
  CFG = INFO.config || {}; aplicarTema(CFG); montarApp(CFG, SLUG, "painel");
  document.title = "Loja · " + (CFG.nome_curto || CFG.nome || "");
  $("carregando").hidden = true;
  prenderVoltar("loja"); mostrar("loja");
  if(location.hash === "#produtos") ir("produtos");
})();
