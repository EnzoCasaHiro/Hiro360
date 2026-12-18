/* ---------- medicação de hoje (mesmo registro da tela Cuidados e rotina: medreg) ---------- */
/* atrasada depois do tempo definido em Empresa (padrão 30 minutos) */
const ccAtrasada=(s,data)=>{if(S.medreg[s.id]||!s.h)return false;const h=hojeIso(),t=Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30;return data<h||(data===h&&minDe(s.h)+t<=minDe(agoraHM()))};
function ccMed(r){
  const h=hojeIso();MAR.data=h;
  const s=marSlots(h).filter(x=>x.r.id===r.id),ed=podeEd("cuid");
  return `<div class="card"><h3 style="margin-top:0">Medicação de hoje</h3>${ccQuemAdm(ed)}
   ${s.length?s.map(x=>ccDoseLinha(x,h,ed,false)).join(""):`<div class="empty">Nenhum medicamento prescrito para hoje.</div>`}</div>${ccEstoque(r)}${entHtml(r.id,"data-ccent")}`;
}
/* estoque dos remédios deste residente: saldo, uso por dia e quando acaba */
function ccEstoque(r){
  const M=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso()),pode=medEstPode();if(!M.length)return "";
  return `<div class="card"><h3 style="margin-top:0">Estoque dos remédios</h3>${M.map(m=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span>${n?`<span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>`:""}${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join("")}
   <p class="sub">Cada dose registrada como “Administrado” desconta do saldo. ${pode?"":"Para corrigir a contagem, peça à enfermagem."}</p></div>`;
}
/* "quem está administrando": já vem com o integrante ligado à conta */
function ccQuemAdm(ed){
  if(!MAR.por){const v=typeof xoC==="function"?(xoC().vinculos||{})[ACC.uid]:"";if(v&&S.integrantes[v])MAR.por=v}
  return ed?`<label>Quem está administrando *</label><select id="ccpor"><option value=""></option>${xIntegOpts(MAR.por,true)}</select>`:`<p class="sub">Seu perfil só consulta a medicação.</p>`;
}
/* uma dose: horário, remédio, situação e botões (comRes: mostra o residente, para a lista de todos) */
function ccDoseLinha(x,h,ed,comRes){
    const g=S.medreg[x.id],atr=ccAtrasada(x,h),st=g?MAR_ST[g.status]:null,quem=g&&S.integrantes[g.por]?nomeInteg(S.integrantes[g.por]):"";
    return `<div class="cc-item"><div class="cc-l1"><span class="cc-hora">${esc(x.h||"—")}</span>${comRes?`<a href="#" data-ccr="${esc(x.r.id)}"><b>${esc(resNome(x.r))}</b></a>${(x.r.alergias||"").trim()?`<span class="cc-chip al">Alergia</span>`:""}`:""}<b>${esc(x.m.nome||"")}</b><span class="sub">${esc([x.m.dose,x.m.via].filter(Boolean).join(" · "))}</span>${x.m.controlado?`<span class="cc-chip av">Controlado</span>`:""}</div>
     ${x.m.obs?`<div class="sub">${esc(x.m.obs)}</div>`:""}
     <div class="cc-acoes">${g?`<span class="cc-chip ${g.status==="dado"?"":"al"}">${esc(st?st[0]:g.status)}${g.em?" às "+esc(new Date(g.em).toTimeString().slice(0,5)):""}${quem?" · "+esc(quem):""}</span>${g.obs?`<span class="sub">${esc(g.obs)}</span>`:""}${ed?`<button class="b sec sm" data-ccm="${esc(x.id)}|desfaz">Desfazer</button>`:""}`
      :(atr?`<span class="cc-chip al">Atrasada</span>`:"")+(ed?`<button class="b sm" data-ccm="${esc(x.id)}|dado">Administrado</button><button class="b sec sm" data-ccm="${esc(x.id)}|recusado">Recusou</button><button class="b sec sm" data-ccm="${esc(x.id)}|indisponivel">Não disponível</button>`:"")}</div></div>`;
}
