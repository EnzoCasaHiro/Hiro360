/* ---------- residente aberto: cabeçalho e abas ---------- */
function ccResidente(r){
  const id=idadeDe(r.nasc),al=(r.alergias||"").trim();
  const corpo=({med:ccMed,est:ccEstTab,evo:ccEvo,vit:ccVit,rot:ccRot,rel:ccRel}[CC.tab]||ccMed)(r);
  return `<button class="b sec sm" id="ccvolta">‹ Todos os residentes</button>
   <div class="card" style="margin-top:10px;display:flex;gap:14px;align-items:center">${ccFoto(r)}<div style="flex:1"><h2 style="margin:0">${esc(resNome(r))}</h2>
    <div class="cc-info">${[r.quarto?"Quarto "+esc(r.quarto):"",id!==""?id+" anos":"",GRAUS[r.grau]?esc(GRAUS[r.grau]):"",r.dieta?"Dieta "+esc(r.dieta):""].filter(Boolean).join(" · ")}</div>
    ${al?`<div class="cc-chip al" style="margin-top:6px">Alergias: ${esc(al)}</div>`:""}${(r.riscos||[]).length?`<div class="cc-chip av" style="margin-top:6px">Riscos: ${esc(r.riscos.join(", "))}</div>`:""}
    ${(r.cuidados||"").trim()?`<div class="cc-info" style="margin-top:6px"><b>Cuidados:</b> ${esc(r.cuidados)}</div>`:""}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="b sec sm" data-ccfi="${esc(r.id)}">${ic("clipboard")} Ficha</button><button class="b sec sm" data-cclk="${esc(r.id)}|paisi">${ic("sheet")} PAISI</button><button class="b sm" data-ccemg="${esc(r.id)}" style="background:#c62828;border-color:#c62828" title="Relatório para o pronto atendimento (PDF)">${ic("file")} Emergência</button></div></div>
   <div class="cc-tabs">${CC_TABS.map(([k,l])=>`<button class="${CC.tab===k?"on":""}" data-cctab="${k}">${l}</button>`).join("")}</div>${corpo}`;
}
