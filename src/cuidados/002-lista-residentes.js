/* ---------- lista de residentes: filtro, cadastro e um cartão por residente (com os avisos e atalhos) ---------- */
const CC_LINKS=[["ficha","Dados gerais","clipboard"],["med","Medicamentos","pill"],["evo","Evolução","edit"],["vit","Sinais vitais","heart"],["rot","Rotina","clock"],["paisi","PAISI","sheet"]];
function ccLista(){
  const h=hojeIso(),q=estNorm(CC.q),sl=marSlots(h);
  const L=resAll().filter(r=>(CC.ina?!resAtivo(r):resAtivo(r))&&(!q||estNorm(resNome(r)+" "+(r.nome||"")+" "+(r.quarto||"")).includes(q))).sort((a,b)=>resNome(a).localeCompare(resNome(b),"pt"));
  const cards=L.map(r=>{
    const at=resAtivo(r),s=at?sl.filter(x=>x.r.id===r.id):[],pend=s.filter(x=>!S.medreg[x.id]).length,atr=s.filter(x=>ccAtrasada(x,h)).length;
    const acab=at?(r.meds||[]).filter(m=>(!m.fim||m.fim>=h)&&medEstNivel(m)>=2).length:0,v=at?xpUlt("vitais",r.id):null,fl=v?xpVitaisFlags(v):[],evo=at?evoAll().filter(e=>e.res===r.id&&e.data===h).length:0,id=idadeDe(r.nasc);
    const links=CC_LINKS.filter(([k])=>at||k==="ficha").map(([k,l,i])=>`<button class="cc-lk" data-cclk="${esc(r.id)}|${k}">${ic(i)}<span>${l}</span></button>`).join("");
    return `<div class="cc-linha"><button class="cc-esq" data-${at?"ccr":"ccfi"}="${esc(r.id)}">${ccFoto(r)}<div><div class="cc-tit">${r.quarto?esc(r.quarto)+" - ":""}${esc(resNome(r))}</div>
      <div class="cc-info"><b>Entrada:</b> ${r.entrada?esc(brDate(r.entrada)):"—"} &nbsp;<b>Idade:</b> ${id!==""?id:"—"}<br><b>Dieta:</b> ${esc(r.dieta||"geral")} &nbsp;<b>${esc(GRAU_CURTO[r.grau]||"")}</b>${at?"":` &nbsp;<b>${esc(r.sit||"")}</b>`}</div>
      <div>${(r.alergias||"").trim()?`<span class="cc-chip al">Alergia</span>`:""}${atr?`<span class="cc-chip al">${atr} dose(s) atrasada(s)</span>`:""}${pend-atr>0?`<span class="cc-chip av">${pend-atr} dose(s) a dar</span>`:""}${fl.length?`<span class="cc-chip al">Sinais vitais alterados</span>`:""}${acab?`<span class="cc-chip al">${acab} remédio(s) acabando</span>`:""}${at?`<span class="cc-chip">${evo?evo+" evolução(ões) hoje":"Sem evolução hoje"}</span>`:""}</div></div></button>
     <div class="cc-lks">${links}</div><div class="cc-lado"><button class="b sec sm" data-ccfi="${esc(r.id)}" title="Abrir a ficha cadastral">${ic(rfPode()?"edit":"eye")}</button></div></div>`;
  }).join("");
  return `<div class="card cc-barra"><input id="ccq" placeholder="Filtrar por nome ou leito" value="${esc(CC.q)}"><label class="rf-ck"><input type="checkbox" id="ccina" ${CC.ina?"checked":""}><span>Inativos</span></label><span class="grow"></span>
    ${rfPode()?`<button class="b" id="ccnovo">${ic("plus")} Cadastro de Residente</button>`:""}</div>
   <div class="card">${cards||`<div class="empty">${q?"Nenhum residente com esse nome.":CC.ina?"Nenhum residente inativo.":"Nenhum residente ativo cadastrado."}</div>`}</div>`;
}
