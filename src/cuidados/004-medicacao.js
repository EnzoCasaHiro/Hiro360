/* ---------- medicação de hoje (mesmo registro da tela Cuidados e rotina: medreg) ---------- */
/* atrasada depois do tempo definido em Empresa (padrão 30 minutos) */
const ccAtrasada=(s,data)=>{if(S.medreg[s.id]||!s.h)return false;const h=hojeIso(),t=Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30;return data<h||(data===h&&minDe(s.h)+t<=minDe(agoraHM()))};
function ccMed(r){
  const h=hojeIso();MAR.data=h;
  const s=marSlots(h).filter(x=>x.r.id===r.id),ed=podeEd("cuid");
  return `<div class="card"><h3 style="margin-top:0">Medicação de hoje</h3>${ccQuemAdm(ed)}
   ${s.length?s.map(x=>ccDoseLinha(x,h,ed,false)).join(""):`<div class="empty">Nenhum medicamento prescrito para hoje.</div>`}</div>`;
}
/* aba "Estoque e entradas": saldo de cada remédio e as entradas (compras e doações) */
function ccEstTab(r){return (ccEstoque(r)||`<div class="card"><div class="empty">Nenhum remédio em uso.</div></div>`)+entHtml(r.id,"data-ccent")}
/* estoque dos remédios deste residente: saldo, uso por dia e quando acaba */
function ccEstoque(r){
  const M=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso()),pode=medEstPode();if(!M.length)return "";
  return `<div class="card"><h3 style="margin-top:0">Estoque dos remédios</h3>${M.map(m=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span>${n?`<span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>`:""}${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join("")}
   <p class="sub">Cada dose registrada como “Administrado” desconta do saldo. ${pode?"":"Para corrigir a contagem, peça à enfermagem."}</p></div>`;
}
/* quem administra é sempre quem está logado: só mostra o nome, não dá para escolher outra pessoa */
function ccQuemAdm(ed){
  return ed?`<div class="cc-quem">${ic("user")} Registrando como <b>${esc(f4Quem()||"(sem nome)")}</b></div>`:`<p class="sub">Seu perfil só consulta a medicação.</p>`;
}
/* uma dose: horário, remédio, situação e botões (comRes: mostra o residente, para a lista de todos) */
function ccDoseLinha(x,h,ed,comRes){
  const g=S.medreg[x.id],atr=!g&&ccAtrasada(x,h),st=g?MAR_ST[g.status]:null,quem=marQuem(g),al=(x.r.alergias||"").trim();
  const situacao=g?`<div class="cc-dst ${g.status==="dado"?"ok":"nao"}">${g.status==="dado"?"✓ ":""}${esc(st?st[0]:g.status)}${g.em?" às "+esc(new Date(g.em).toTimeString().slice(0,5)):""}${quem?" · "+esc(quem):""}${g.obs?" · "+esc(g.obs):""}</div>`:"";
  const botoes=!ed?"":g?`<button class="b sec" data-ccm="${esc(x.id)}|desfaz">Desfazer</button>`
    :`<button class="b" data-ccm="${esc(x.id)}|dado">Administrado</button><button class="b sec" data-ccm="${esc(x.id)}|recusado">Recusou</button><button class="b sec" data-ccm="${esc(x.id)}|indisponivel">Não disponível</button>`;
  return `<div class="cc-dose${atr?" atr":""}${g?" feito":""}">
    <div class="cc-dh">${esc(x.h||"—")}${atr?"<small>atrasada</small>":g?"<small>registrada</small>":""}</div>
    <div class="cc-dm">${comRes?`<div class="cc-dl"><button class="cc-dres" data-ccr="${esc(x.r.id)}">${esc(resNome(x.r))}</button>${x.r.quarto?`<span class="sub">Quarto ${esc(x.r.quarto)}</span>`:""}${al?`<span class="cc-chip al" style="margin:0" title="${esc(al)}">Alergia: ${esc(al)}</span>`:""}</div>`:""}
     <div class="cc-dmed"><b>${esc(x.m.nome||"")}</b> <span class="sub">${esc([x.m.dose,x.m.via].filter(Boolean).join(" · "))}</span>${x.m.controlado?` <span class="cc-chip av" style="margin:0">Controlado</span>`:""}</div>
     ${x.m.obs?`<div class="sub">${esc(x.m.obs)}</div>`:""}${situacao}</div>
    <div class="cc-dbt">${botoes}</div></div>`;
}
