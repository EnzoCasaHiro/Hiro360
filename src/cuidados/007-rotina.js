/* ---------- rotina: eliminação, refeição, líquidos, mudança de posição (config/x_m_pres) e banho (config/x_m_agenda) ---------- */
const CC_ROT=[["elim","Eliminação",x=>[x.tipo,x.asp].filter(Boolean).join(" — ")],["aceitacao","Refeição",x=>`${x.ref||""}: comeu ${x.pct??"?"}%`],["hidrico","Líquidos",x=>`entrou ${+x.ent||0} mL · saiu ${+x.sai||0} mL${x.obs?" ("+x.obs+")":""}`],["decubito","Mudança de posição",x=>x.pos||""]];
function ccRot(r){
  const h=hojeIso(),ed=ccEvoOk(),C=xmcfg("pres");
  const hoje=CC_ROT.flatMap(([k,l,t])=>(C[k]||[]).filter(x=>x.res===r.id&&x.data===h).map(x=>({l,hora:x.hora||"",txt:t(x)}))).sort((a,b)=>b.hora.localeCompare(a.hora));
  // o banho abre no residente aberto e em hoje; depois a pessoa pode trocar residente e data no próprio bloco
  if(CC.banhoPara!==r.id){CC.banhoPara=r.id;XM.sim.cl_banho=r.id;XM.sim.cp_banho=h}
  let banho="";try{banho=xdBanho.html()}catch(e){console.error(e)}
  return `<div class="card"><h3 style="margin-top:0">Registrar</h3>${ed?`<div class="cc-acoes">${CC_ROT.map(([k,l])=>`<button class="b sec" data-ccn="pres|${k}">${l}</button>`).join("")}</div>`:`<p class="sub">Seu perfil só consulta esses registros.</p>`}
   <h4 style="margin:14px 0 2px">Hoje</h4>${hoje.length?hoje.map(x=>`<div class="cc-item"><b>${esc(x.hora||"—")}</b> · ${esc(x.l)}: ${esc(x.txt)}</div>`).join(""):`<div class="empty">Nada registrado hoje.</div>`}</div>${banho}`;
}
