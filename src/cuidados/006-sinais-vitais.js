/* ---------- sinais vitais e glicemia (mesmos registros do Prontuário: config/x_m_pres) ---------- */
function ccVit(r){
  const ed=ccEvoOk(),ult=(k,n)=>((xmcfg("pres")[k])||[]).filter(x=>x.res===r.id).sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||""))).slice(0,n);
  const V=ult("vitais",10),G=ult("glicemia",5),num=v=>v==null||v===""?"—":esc(String(v).replace(".",","));
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Sinais vitais</h3>${ed?`<div class="cc-acoes" style="margin:0"><button class="b" data-ccn="pres|vitais">Aferir sinais vitais</button><button class="b sec" data-ccn="pres|glicemia">Glicemia</button></div>`:""}</div>
   ${V.length?V.map(x=>{const f=xpVitaisFlags(x);return `<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(x.data))} ${esc(x.hora||"")}</b>${x.prof?`<span class="sub">${esc(x.prof)}</span>`:""}</div>
    <div>PA ${x.pas!=null||x.pad!=null?num(x.pas)+"/"+num(x.pad):"—"} · FC ${num(x.fc)} · FR ${num(x.fr)} · Temp. ${num(x.temp)} · SpO₂ ${x.spo2!=null&&x.spo2!==""?num(x.spo2)+"%":"—"}</div>
    ${f.length?`<span class="cc-chip al">${esc(f.join(" · "))}</span>`:""}</div>`}).join(""):`<div class="empty">Nenhuma aferição registrada.</div>`}
   ${G.length?`<h4 style="margin:14px 0 2px">Glicemia</h4>`+G.map(x=>{const m=xpMeta(r.id),fora=+x.v<m.min||+x.v>m.max;return `<div class="cc-item"><b>${esc(brDate(x.data))} ${esc(x.hora||"")}</b> · <b style="${fora?"color:#c62828":""}">${num(x.v)} mg/dL</b> <span class="sub">${esc(x.mom||"")}${x.ins!=null&&x.ins!==""?" · insulina "+num(x.ins)+" U":""}</span></div>`}).join(""):""}</div>`;
}
/* novo registro com o residente já escolhido (usa o formulário de sempre) */
function ccNovo(mod,key,rid){
  if(!ccEvoOk())return toast("Seu perfil não permite registrar isto.",true);
  const k="f_"+mod+key,antes=XM.sim[k];XM.sim[k]=rid;
  try{xmRegEdit(mod,key)}catch(e){console.error(e);toast("Não foi possível abrir o formulário.",true)}
  finally{if(antes===undefined)delete XM.sim[k];else XM.sim[k]=antes}
}
