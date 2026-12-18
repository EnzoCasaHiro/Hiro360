/* ---------- Medicamentos: as doses de hoje de todos os residentes, por horário ---------- */
const CCM={filtro:"pend",por:""};
function ccMedDia(){
  const h=hojeIso();MAR.data=h;
  const ed=podeEd("cuid"),todas=marSlots(h),pend=todas.filter(x=>!S.medreg[x.id]),atr=todas.filter(x=>ccAtrasada(x,h));
  const L0=CCM.filtro==="atr"?atr:CCM.filtro==="pend"?pend:todas,L=CCM.por?L0.filter(x=>marQuem(S.medreg[x.id])===CCM.por):L0;
  return banner("","Medicamentos","Doses de hoje de todos os residentes, pela ordem do horário.","clipboard")+`<div class="card">
   <div class="stats"><div class="stat"><b>${todas.length-pend.length}</b><span>registradas</span></div><div class="stat ${pend.length?"warn":""}"><b>${pend.length}</b><span>a dar</span></div><div class="stat ${atr.length?"warn":""}"><b>${atr.length}</b><span>atrasadas</span></div></div>
   <div class="row" style="align-items:flex-end;margin-top:10px"><div><label>Mostrar</label><select id="ccmf">${[["pend","A dar"],["atr","Atrasadas"],["todas","Todas"]].map(([k,l])=>`<option value="${k}" ${CCM.filtro===k?"selected":""}>${l}</option>`).join("")}</select></div><div><label>Administrado por</label><select id="ccpor">${marPorOpts(todas.map(x=>S.medreg[x.id]).filter(Boolean),CCM.por)}</select></div></div>${ccQuemAdm(ed)}
   ${L.length?L.map(x=>ccDoseLinha(x,h,ed,true)).join(""):`<div class="empty">${CCM.filtro==="todas"?"Nenhum medicamento prescrito para hoje.":"Nada nesta lista agora."}</div>`}</div>${ccAcabando()}`;
}
/* remédios que acabam em até 10 dias, de todos os residentes (cada um tem o seu estoque) */
function ccAcabando(){
  const h=hojeIso(),L=resAtivos().flatMap(r=>(r.meds||[]).filter(m=>(!m.fim||m.fim>=h)&&medEstNivel(m)).map(m=>({r,m,e:medEst(m)}))).sort((a,b)=>a.e.dias-b.e.dias),pode=medEstPode();
  return `<div class="card"><h3 style="margin-top:0">Remédios acabando <span class="sub">(até 10 dias)</span></h3>${L.length?L.map(({r,m})=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><a href="#" data-ccr="${esc(r.id)}"><b>${esc(resNome(r))}</b></a><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span><span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join(""):`<div class="empty">Nenhum remédio acabando nos próximos 10 dias.</div>`}
   <p class="sub">Só entram os remédios com estoque informado. Para informar, use “Ajustar estoque” na aba Medicação de cada residente.</p></div>`;
}
