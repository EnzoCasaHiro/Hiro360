/* ---------- Passagem de plantão: resumo do plantão (diurno 07h–19h, noturno 19h–07h) e recados para a equipe seguinte ----------
   O resumo é montado na hora com os registros de sempre (medreg, evo_AAAA, ocor2, config/x_m_pres).
   Os recados ficam na coleção "plantao" ({turno:"AAAA-MM-DD_D|N", texto, por, em}); no servidor, quem só edita
   Cuidados escreve recado novo, mas não altera nem apaga o que já foi salvo (lib/permissoes.js). */
const CCP={turno:""};
const CCP_MAX=2000;
function ccTurnoAgora(){const d=new Date(),h=d.getHours(),hoje=hojeIso();return h>=7&&h<19?hoje+"_D":h>=19?hoje+"_N":addDaysIso(hoje,-1)+"_N"}
const ccTurnoAnt=t=>{const[d,k]=t.split("_");return k==="N"?d+"_D":addDaysIso(d,-1)+"_N"};
const ccTurnoProx=t=>{const[d,k]=t.split("_");return k==="D"?d+"_N":addDaysIso(d,1)+"_D"};
function ccTurnoJanela(t){const[d,k]=t.split("_");return k==="D"?{ini:d+" 07:00",fim:d+" 19:00"}:{ini:d+" 19:00",fim:addDaysIso(d,1)+" 07:00"}}
const ccTurnoNome=t=>{const[d,k]=t.split("_");return (k==="D"?"Plantão diurno de ":"Plantão noturno de ")+brDate(d)+(k==="D"?" (7h às 19h)":" (19h às 7h do dia seguinte)")};
/* registro sem hora conta como meio-dia (plantão diurno) */
const ccNoTurno=(j,data,hora)=>{if(!data)return false;const k=data+" "+(hora||"12:00");return k>=j.ini&&k<j.fim};
function ccPlantaoDados(t){
  const j=ccTurnoJanela(t),[d,k]=t.split("_"),datas=k==="N"?[d,addDaysIso(d,1)]:[d];
  const doses=datas.flatMap(dt=>marSlots(dt).filter(s=>s.h&&ccNoTurno(j,dt,s.h)).map(s=>({...s,dt})));
  const eu=estNorm(ccQuem()),so=!ruExtras().verEvo&&!ACC.gestor;
  const evos=evoAll().filter(e=>ccNoTurno(j,e.data,e.hora));
  const P=xmcfg("pres");
  return {
    doses,dadas:doses.filter(s=>(S.medreg[s.id]||{}).status==="dado"),
    naoDadas:doses.filter(s=>S.medreg[s.id]&&S.medreg[s.id].status!=="dado"),
    semReg:doses.filter(s=>!S.medreg[s.id]),
    interc:evos.filter(e=>e.interc&&(!so||(eu&&estNorm(e.prof||"").startsWith(eu)))),
    ocor:xs("ocor2").filter(o=>ccNoTurno(j,o.data,o.hora)),
    vitais:(P.vitais||[]).filter(v=>ccNoTurno(j,v.data,v.hora)&&xpVitaisFlags(v).length),
    semEvo:resAtivos().filter(r=>!evos.some(e=>e.res===r.id)),
    recados:t2=>xs("plantao").filter(p=>p.turno===t2).sort((a,b)=>String(a.em||"").localeCompare(String(b.em||"")))
  };
}
function ccPlantao(){
  const agora=ccTurnoAgora();if(!CCP.turno||CCP.turno>agora)CCP.turno=agora;
  const t=CCP.turno,D=ccPlantaoDados(t),atual=t===agora,ed=podeEd("cuid");
  const passou=!atual,resN=id=>{const r=resAll().find(x=>x.id===id);return r?resNome(r):"—"};
  const dose=s=>{const g=S.medreg[s.id];return `<div class="cc-item"><div class="cc-l1"><span class="cc-hora">${esc(s.h)}</span><a href="#" data-ccr="${esc(s.r.id)}"><b>${esc(resNome(s.r))}</b></a><span>${esc(s.m.nome||"")}</span><span class="sub">${esc([s.m.dose,s.m.via].filter(Boolean).join(" · "))}</span>${g?`<span class="cc-chip al">${esc((MAR_ST[g.status]||[g.status])[0])}</span>`:ccAtrasada(s,s.dt)?`<span class="cc-chip al">Atrasada</span>`:""}</div>${g&&g.obs?`<div class="sub">${esc(g.obs)}</div>`:""}</div>`};
  const bloco=(tit,L,vazio,fn)=>`<div class="card"><h3 style="margin-top:0">${tit} <span class="sub">(${L.length})</span></h3>${L.length?L.map(fn).join(""):`<div class="empty">${vazio}</div>`}</div>`;
  const recado=p=>`<div class="cc-item"><div class="cc-l1"><b>${esc(p.por||"—")}</b><span class="sub">${typeof p.em==="string"&&!isNaN(Date.parse(p.em))?esc(brDate(p.em.slice(0,10))+" "+new Date(p.em).toTimeString().slice(0,5)):""}</span></div><div class="cc-txt">${esc(p.texto||"")}</div></div>`;
  const ant=D.recados(ccTurnoAnt(t)),meus=D.recados(t);
  return banner("","Passagem de plantão","O que aconteceu no plantão e os recados para a equipe seguinte.","clock")+
  `<div class="card cc-barra"><button class="b sec sm" id="ccpant">‹ Plantão anterior</button><b style="flex:1;text-align:center">${esc(ccTurnoNome(t))}${atual?" · em andamento":""}</b><button class="b sec sm" id="ccpprox" ${atual?"disabled":""}>Próximo ›</button>${!atual?`<button class="b sm" id="ccpagora">Plantão atual</button>`:""}</div>
   <div class="card"><div class="stats"><div class="stat"><b>${D.dadas.length}</b><span>doses dadas</span></div><div class="stat ${D.naoDadas.length?"warn":""}"><b>${D.naoDadas.length}</b><span>recusadas ou em falta</span></div><div class="stat ${D.semReg.length?"warn":""}"><b>${D.semReg.length}</b><span>${passou?"sem registro":"a dar"}</span></div><div class="stat ${D.interc.length+D.ocor.length?"warn":""}"><b>${D.interc.length+D.ocor.length}</b><span>intercorrências e ocorrências</span></div><div class="stat ${D.vitais.length?"warn":""}"><b>${D.vitais.length}</b><span>sinais vitais alterados</span></div></div></div>
   <div class="card"><h3 style="margin-top:0">Recados do plantão anterior</h3>${ant.length?ant.map(recado).join(""):`<div class="empty">Nenhum recado deixado.</div>`}</div>
   <div class="card"><h3 style="margin-top:0">Recados para o próximo plantão</h3>${meus.map(recado).join("")||(atual?"":`<div class="empty">Nenhum recado deixado.</div>`)}
    ${atual&&ed?`<label>Novo recado</label><textarea id="ccptxt" maxlength="${CCP_MAX}" style="min-height:90px" placeholder="O que a próxima equipe precisa saber: quem precisa de atenção, o que ficou pendente, avisos da enfermagem ou da família."></textarea><div class="cc-acoes"><button class="b" id="ccpsv">Deixar recado</button></div><p class="sub">Depois de salvo, o recado não pode ser alterado nem apagado pelo cuidador. Se precisar corrigir, deixe outro recado.</p>`:""}
    ${atual&&!ed?`<p class="sub">Seu perfil só consulta os recados.</p>`:""}</div>
   ${bloco(passou?"Doses sem registro":"Doses ainda a dar",D.semReg,passou?"Todas as doses do plantão foram registradas.":"Nenhuma dose pendente neste plantão.",dose)}
   ${bloco("Doses recusadas ou em falta",D.naoDadas,"Nenhuma.",dose)}
   ${bloco("Intercorrências e ocorrências",[...D.interc.map(e=>({tipo:"e",x:e})),...D.ocor.map(o=>({tipo:"o",x:o}))],"Nenhuma registrada neste plantão.",({tipo,x})=>tipo==="e"
     ?`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(x.data))} ${esc(x.hora||"")}</b><a href="#" data-ccr="${esc(x.res)}"><b>${esc(resN(x.res))}</b></a><span class="sub">Evolução${x.prof?" · "+esc(x.prof):""}</span></div><div class="cc-txt">${esc(x.texto||"")}</div></div>`
     :`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(x.data))} ${esc(x.hora||"")}</b><a href="#" data-ccr="${esc(x.res)}"><b>${esc(resN(x.res))}</b></a><span class="cc-chip al">${esc(x.tipo||"Ocorrência")}</span><span class="sub">${esc(x.grav||"")}${x.status?" · "+esc(x.status):""}</span></div><div class="cc-txt">${esc(x.desc||"")}</div>${x.conduta?`<div class="sub">Conduta: ${esc(x.conduta)}</div>`:""}</div>`)}
   ${bloco("Sinais vitais alterados",D.vitais,"Nenhuma aferição alterada neste plantão.",v=>`<div class="cc-item"><div class="cc-l1"><b>${esc(v.hora||"")}</b><a href="#" data-ccr="${esc(v.res)}"><b>${esc(resN(v.res))}</b></a><span class="cc-chip al">${esc(xpVitaisFlags(v).join(" · "))}</span></div></div>`)}
   ${bloco("Residentes sem evolução neste plantão",D.semEvo,"Todos os residentes têm evolução neste plantão.",r=>`<div class="cc-item"><a href="#" data-cclk="${esc(r.id)}|evo">${r.quarto?esc(r.quarto)+" - ":""}${esc(resNome(r))}</a></div>`)}
   <p class="sub">Registros sem hora contam no plantão diurno.</p>`;
}
function ccPlaBind(){
  const re=()=>ccRender(true);
  const a=$("ccpant");if(a)a.onclick=()=>{CCP.turno=ccTurnoAnt(CCP.turno);re()};
  const p=$("ccpprox");if(p)p.onclick=()=>{CCP.turno=ccTurnoProx(CCP.turno);re()};
  const g=$("ccpagora");if(g)g.onclick=()=>{CCP.turno=ccTurnoAgora();re()};
  const sv=$("ccpsv");if(sv)sv.onclick=()=>{
    const texto=$("ccptxt").value.trim();if(!texto)return toast("Escreva o recado.",true);
    if(texto.length>CCP_MAX)return toast("Recado muito longo (até "+CCP_MAX+" letras).",true);
    if(CCP.turno!==ccTurnoAgora())return toast("O plantão mudou. Abra o plantão atual para deixar o recado.",true);
    const id=uid8();
    try{put("plantao",id,{turno:CCP.turno,texto,por:ccQuem(),em:new Date().toISOString()});if(S.plantao&&S.plantao[id]){toast("Recado salvo.");re()}}
    catch(e){console.error(e);toast("Não foi possível salvar o recado.",true)}
  };
}
