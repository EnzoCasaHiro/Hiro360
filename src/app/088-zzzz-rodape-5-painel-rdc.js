/* ---------- Painel Operacional × RDC 502 (completo): execução do dia + conformidade documental ----------
   Tudo calculado com os registros que a equipe já faz no sistema: doses (medreg), sinais vitais e rotina
   (x_m_pres), evoluções (evo_AAAA), vacinas, receitas, PAISI, cadastro dos residentes, contratos,
   ocorrências do mês e a escala (equipe mínima, que era a página anterior e continua aqui dentro). */
const RDCP={tab:"op",ym:hojeIso().slice(0,7),per:12,evo:"grau"};
const RDCP_TABS=[["op","Visão operacional","heart"],["doc","Conformidade documental RDC 502","shield"],["perfil","Perfil dos residentes","users"],["adm","Admissões e saídas","merge"]];
const _rdcEquipe={html:ROD_PG.rdc.html,bind:ROD_PG.rdc.bind};
(function(){
  const st=document.createElement("style");
  st.textContent=`.rp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
  .rp-k{display:flex;gap:12px;align-items:center}.rp-k .i{width:40px;height:40px;padding:9px;border:1px solid var(--line);border-radius:10px;color:var(--verde-medio);flex:none}
  .rp-k b{font-size:24px;display:block;line-height:1.1}.rp-k span{font-size:12px;color:var(--mute);text-transform:uppercase}
  .rp-ad{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .rp-a{border:1px solid var(--line);border-top:3px solid var(--c,#999);border-radius:10px;padding:10px 12px}.rp-a h5{margin:0 0 4px;font-size:12.5px;text-transform:uppercase;color:var(--mute)}
  .rp-a b{font-size:22px;color:var(--c)}.rp-a div{font-size:12.5px}.rp-a i{font-size:12px;color:var(--mute)}
  .rp-bar{height:8px;background:var(--line);border-radius:6px;overflow:hidden;margin:6px 0}.rp-bar>span{display:block;height:100%;background:var(--c,#2e7d32)}
  .rp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}.rp-tabs button{border:1px solid var(--line);background:var(--card);border-radius:10px 10px 0 0;padding:10px 14px;font:inherit;cursor:pointer;color:var(--ink);display:flex;gap:8px;align-items:center}
  .rp-tabs button.on{border-bottom:3px solid var(--verde-medio);color:var(--verde-medio);font-weight:600}.rp-tabs .i{width:16px;height:16px}
  .rp-sec{border-left:4px solid var(--c,#2e7d32);background:var(--card);border-radius:8px;padding:10px 14px;margin:16px 0 10px}.rp-sec b{text-transform:uppercase;font-size:13.5px}.rp-sec div{font-size:12.5px;color:var(--mute)}
  .rp-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px}.rp-g2>.card{margin:0}
  .rp-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;text-align:center}.rp-big b{font-size:26px;display:block}.rp-big span{font-size:11.5px;color:var(--mute);text-transform:uppercase}
  .rp-l{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--line);font-size:13.5px}.rp-l:last-child{border-bottom:0}
  .rp-ok{color:#2e7d32}.rp-no{color:#c62828}.rp-at{color:#b26a00}`;
  document.head.appendChild(st);
})();
const rpCor=p=>p==null?"#999":p>=.8?"#2e7d32":p>=.5?"#e0a100":"#c62828";
const rpPct=(a,b)=>b?a/b:null;
const rpFmt=p=>p==null?"—":Math.round(p*100)+"%";
const rpBar=(p,c)=>`<div class="rp-bar" style="--c:${c||rpCor(p)}"><span style="width:${Math.round((p||0)*100)}%"></span></div>`;
const rpQuando=x=>new Date((x.data||"")+"T"+(String(x.hora||"00:00").slice(0,5))+":00");
function rpDados(){
  const h=hojeIso(),at=resAtivos(),ids=new Set(at.map(r=>r.id)),agora=Date.now(),P=xmcfg("pres"),RC=xmcfg("res");
  const vit=(P.vitais||[]).filter(x=>ids.has(x.res));
  const vit8=vit.filter(x=>agora-rpQuando(x)<=8*3600e3&&rpQuando(x)<=agora+6e4);
  const ultVit=Object.fromEntries(at.map(r=>[r.id,vit.filter(x=>x.res===r.id).reduce((m,x)=>!m||rpQuando(x)>rpQuando(m)?x:m,null)]));
  const sl=marSlots(h),tol=Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30,agHM=minDe(agoraHM());
  const dadas=sl.filter(s=>S.medreg[s.id]&&S.medreg[s.id].status==="dado").length;
  const atrasadas=sl.filter(s=>!S.medreg[s.id]&&s.h&&minDe(s.h)+tol<=agHM);
  const medsAt=r=>(Array.isArray(r.meds)?r.meds:[]).filter(m=>(!m.inicio||m.inicio<=h)&&(!m.fim||m.fim>=h));
  const evo=evoAll(),d7=addDaysIso(h,-6),evo7=evo.filter(e=>e.data>=d7&&e.data<=h&&ids.has(e.res));
  const vac=new Set((P.vacinas||[]).map(x=>x.res)),paisi=P.paisi||{};
  const rec=(P.receitas||[]).filter(x=>ids.has(x.res)),recUlt=rec.filter(x=>!rec.some(y=>y.res===x.res&&y.med===x.med&&(y.data||"")>(x.data||"")));
  const completo=r=>!!(r.nasc&&(r.cpf||r.cpfNao)&&r.resp&&r.resp.nome&&r.resp.tel&&r.grau&&r.entrada);
  const contrato=new Set((RC.contratos||[]).map(x=>x.res));
  return{h,at,vit,vit8,ultVit,sl,dadas,atrasadas,medsAt,evo,evo7,vac,paisi,rec,recUlt,completo,contrato};
}
function rpAdocao(D){
  const n=D.at.length,dias7=new Set(D.evo7.map(e=>e.data)).size,profs=new Set(D.evo7.map(e=>estNorm(e.prof||"")).filter(Boolean)).size;
  const lanc7=D.evo7.length+["vitais","glicemia","elim","aceitacao","hidrico","decubito"].reduce((t,k)=>t+((xmcfg("pres")[k]||[]).filter(x=>(x.data||"")>=addDaysIso(D.h,-6)).length),0);
  const acomp=D.at.flatMap(r=>((D.paisi[r.id]||{}).acomp||[])),abertos=acomp.filter(a=>!["Atingida","Não atingida","Suspensa"].includes(a.sit)).length;
  const comMed=D.at.filter(r=>D.medsAt(r).length).length,exec=rpPct(D.dadas,D.sl.length);
  const C=[
    ["Cadastro","user",rpPct(D.at.filter(D.completo).length,n),`${D.at.filter(D.completo).length}/${n} residentes com ficha completa`,"nascimento, CPF, responsável, grau e entrada"],
    ["Prontuário","clipboard",dias7/7,`${dias7}/7 dias com evolução`,`${D.evo.filter(e=>e.data===D.h).length} hoje · ${profs} profissionais · ${lanc7} lançamentos na semana`],
    ["Vacinação","shield",rpPct(D.at.filter(r=>D.vac.has(r.id)).length,n),`${D.at.filter(r=>D.vac.has(r.id)).length}/${n} residentes`,D.vac.size?"com registro vacinal":"nenhuma vacina registrada"],
    ["Medicamentos","pill",n?(rpPct(comMed,n)+(exec==null?rpPct(comMed,n):exec))/2:null,`cadastro ${rpFmt(rpPct(comMed,n))} · execução ${rpFmt(exec)}`,`${comMed}/${n} com prescrição vigente`],
    ["Plano (PAISI)","sheet",rpPct(D.at.filter(r=>D.paisi[r.id]).length,n),`${D.at.filter(r=>D.paisi[r.id]).length}/${n} residentes com PAISI`,`${abertos} acompanhamento(s) em aberto`]];
  const val=C.map(c=>c[2]).filter(x=>x!=null),score=val.length?val.reduce((a,b)=>a+b,0)/val.length:null;
  return{C,score,abertos};
}
function rpPendencias(D){
  const L=D.at.map(r=>{
    const t=[],u=D.ultVit[r.id],hs=u?Math.floor((Date.now()-rpQuando(u))/3600e3):null;
    if(hs==null)t.push(["sem sinal vital registrado",3]);else if(hs>=24)t.push([`sinal vital há ${hs}h`,hs>=48?3:2]);else if(hs>=8)t.push([`sinal vital há ${hs}h`,1]);
    const atr=D.atrasadas.filter(s=>s.r.id===r.id).length;if(atr)t.push([`${atr} dose(s) atrasada(s)`,3]);
    if(!D.paisi[r.id])t.push(["sem PAISI",1]);if(!D.vac.has(r.id))t.push(["sem registro vacinal",1]);
    if(!(r.resp&&r.resp.nome))t.push(["sem responsável legal",2]);if(!D.completo(r))t.push(["cadastro incompleto",1]);
    const venc=D.recUlt.filter(x=>x.res===r.id&&x.val&&x.val<D.h).length;if(venc)t.push([`${venc} receita(s) vencida(s)`,2]);
    if(!D.medsAt(r).length)t.push(["sem prescrição",1]);
    return{r,t,g:t.reduce((a,x)=>a+x[1],0)};
  });
  return L.filter(x=>x.t.length).sort((a,b)=>b.g-a.g);
}
function rpOperacional(D){
  const n=D.at.length,cob=new Set(D.vit8.map(x=>x.res)),alt=D.vit8.filter(x=>xpVitaisFlags(x).length),semCol=D.at.filter(r=>!cob.has(r.id));
  const fora=D.at.map(r=>({r,f:D.vit.filter(x=>x.res===r.id&&x.data===D.h).flatMap(x=>xpVitaisFlags(x))})).filter(x=>x.f.length);
  const porRes=D.at.map(r=>({r,n:D.atrasadas.filter(s=>s.r.id===r.id).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  const pend=rpPendencias(D),lac=[["sem registro vacinal",D.at.filter(r=>!D.vac.has(r.id)).length],["sem PAISI — Plano de Atenção Integral",D.at.filter(r=>!D.paisi[r.id]).length],["sem responsável legal",D.at.filter(r=>!(r.resp&&r.resp.nome)).length],["com cadastro incompleto",D.at.filter(r=>!D.completo(r)).length]].filter(x=>x[1]);
  const ym=RDCP.ym,evoM=D.evo.filter(e=>(e.data||"").startsWith(ym)),cats=EVO_CATS.map(c=>{const l=evoM.filter(e=>e.cat===c),ult=D.evo.filter(e=>e.cat===c).reduce((m,e)=>e.data>m?e.data:m,"");return{c,n:l.length,p:new Set(l.map(e=>estNorm(e.prof||"")).filter(Boolean)).size,ult}}).filter(x=>x.n||x.ult);
  const diasM=Math.max(1,Math.min(+ym.slice(5)===+D.h.slice(5,7)&&ym===D.h.slice(0,7)?+D.h.slice(8):new Date(+ym.slice(0,4),+ym.slice(5),0).getDate()));
  const recVig=D.recUlt.filter(x=>!x.val||x.val>=D.h).length,recVenc=D.recUlt.filter(x=>x.val&&x.val<D.h&&x.val>=addDaysIso(D.h,-90)).length,semPresc=D.at.filter(r=>!D.medsAt(r).length).length;
  let evt=null;try{evt=typeof indMes==="function"?indMes(ym).evt:null}catch(e){console.error(e)}
  const sec=(t,s,c)=>`<div class="rp-sec" style="--c:${c}"><b>${t}</b><div>${s}</div></div>`;
  const ab=(rid)=>`<button class="b sec sm" data-rpfi="${esc(rid)}">Ficha</button> <button class="b sec sm" data-rppz="${esc(rid)}">PAISI</button>`;
  return sec("Acompanhamento do dia","Execução do cuidado nas últimas 8 horas e hoje","#c62828")+
  `<div class="card"><h3 style="margin-top:0">Sinais vitais — últimas 8 horas</h3><div class="sub">Cobertura de medição (não é interpretação clínica)</div>
    <div class="rp-big" style="margin-top:8px"><div><b style="color:${rpCor(rpPct(cob.size,n))}">${rpFmt(rpPct(cob.size,n))}</b><span>cobertura 8h · ${cob.size}/${n}</span></div><div><b>${D.vit8.length}</b><span>coletas registradas</span></div><div><b class="${alt.length?"rp-at":""}">${alt.length}</b><span>alterados</span></div></div>
    ${rpBar(rpPct(cob.size,n))}${semCol.length?`<div class="sub">Sem coleta nas últimas 8h: ${semCol.map(r=>esc(resNome(r))).join(", ")}</div>`:""}</div>
   <div class="rp-g2"><div class="card"><h3 style="margin-top:0">Administração de medicação — hoje</h3><div class="sub">Doses dadas entre as previstas para hoje</div>
     <div class="rp-l"><span>${D.dadas}/${D.sl.length} doses administradas</span><b style="color:${rpCor(rpPct(D.dadas,D.sl.length))}">${rpFmt(rpPct(D.dadas,D.sl.length))}</b></div>${rpBar(rpPct(D.dadas,D.sl.length))}
     <div class="sub">${D.sl.filter(s=>S.medreg[s.id]&&S.medreg[s.id].status!=="dado").length} recusada(s) ou indisponível(is) · tolerância de ${Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30} min</div></div>
    <div class="card"><h3 style="margin-top:0">Doses não realizadas — hoje</h3><div class="sub">Passaram do horário com tolerância e não foram registradas</div>
     <div style="font-size:28px;font-weight:700" class="${porRes.length?"rp-no":"rp-ok"}">${porRes.length}</div><div class="sub" style="margin-bottom:6px">residente(s) com dose atrasada · ${D.atrasadas.length} dose(s)</div>
     ${porRes.map(x=>`<div class="rp-l"><span>${esc(resNome(x.r))}</span><span>${x.n} atrasada(s)</span></div>`).join("")}</div></div>`+
  sec("Indicadores de gestão","Sinais fora da faixa, eventos do mês e equipe mínima","#00897b")+
  `<div class="rp-g2"><div class="card"><h3 style="margin-top:0">Sinais fora da faixa — hoje</h3><div style="font-size:28px;font-weight:700" class="${fora.length?"rp-at":"rp-ok"}">${fora.length}</div><div class="sub" style="margin-bottom:6px">residente(s) com registro fora da faixa</div>
     ${fora.map(x=>{const c={};x.f.forEach(f=>{const k=String(f).split(/[ :]/)[0];c[k]=(c[k]||0)+1});return `<div class="rp-l"><span>${esc(resNome(x.r))}</span><span>${esc(Object.entries(c).map(([k,v])=>k+" ×"+v).join(" · "))}</span></div>`}).join("")}</div>
    <div class="card"><h3 style="margin-top:0">Eventos do mês (RDC 502)</h3><div class="sub" style="margin-bottom:6px">Registrados em Cuidados e rotina → Ocorrências</div>
     ${evt?Object.entries(evt).map(([k,v])=>`<div class="rp-l"><span>${esc(k)}</span><b class="${v?"rp-no":""}">${v}</b></div>`).join(""):`<div class="empty">Sem dados de ocorrências.</div>`}</div></div>
   <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Equipe mínima de cuidadores (RDC 502)</h3></div>${_rdcEquipe.html()}`+
  sec("Pendências e ações","O que precisa de atenção agora","#e0a100")+
  (lac.length?`<div class="card" style="background:#fff8e1"><h3 style="margin-top:0">Lacunas gerais</h3>${lac.map(([t,v])=>`<div class="rp-l"><span><b>${v}/${n} residentes (${rpFmt(rpPct(v,n))})</b> ${t}</span></div>`).join("")}</div>`:"")+
  `<div class="card"><h3 style="margin-top:0">Pendências por residente</h3>${pend.length?`<div class="wrap"><table><thead><tr><th>Residente</th><th>Pendências</th><th class="n">Gravidade</th><th></th></tr></thead><tbody>${pend.map(x=>`<tr><td>${esc(resNome(x.r))} <span class="pill">${esc(GRAU_CURTO[x.r.grau]||"")}</span></td><td>${x.t.map(([t,g])=>`<span class="cc-chip ${g>=3?"al":g===2?"av":""}">${esc(t)}</span>`).join("")}</td><td class="n"><b>${x.g}</b></td><td style="white-space:nowrap">${ab(x.r.id)}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">Nenhuma pendência. Parabéns à equipe.</div>`}</div>`+
  sec("Equipe multidisciplinar",`Evoluções em ${esc(ym.slice(5)+"/"+ym.slice(0,4))} por categoria`,"#1565c0")+
  `<div class="card">${cats.length?`<div class="wrap"><table><thead><tr><th>Categoria</th><th>Último lançamento</th><th class="n">Profissionais</th><th class="n">Lançamentos no mês</th></tr></thead><tbody>${cats.map(x=>`<tr><td><b>${esc(x.c)}</b></td><td>${x.ult?esc(brDate(x.ult))+` <span class="sub">(${daysBetweenIso(x.ult,D.h)===0?"hoje":daysBetweenIso(x.ult,D.h)+"d"})</span>`:"—"}</td><td class="n">${x.p}</td><td class="n">${x.n} <span class="sub">(~${(x.n/diasM).toFixed(1).replace(".",",")}/dia)</span></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">Nenhuma evolução registrada neste mês.</div>`}</div>`+
  sec("Medicamentos","Prescrição, receitas e validade","#6a1b9a")+
  `<div class="card"><div class="rp-big"><div><b class="${semPresc?"rp-at":""}">${semPresc}</b><span>residentes sem prescrição</span></div><div><b>${D.at.reduce((t,r)=>t+D.medsAt(r).length,0)}</b><span>medicamentos vigentes hoje</span></div><div><b>${recVig}</b><span>receitas vigentes</span></div><div><b class="${recVenc?"rp-no":""}">${recVenc}</b><span>receitas vencidas (90 dias)</span></div><div><b class="${D.atrasadas.length?"rp-no":""}">${D.atrasadas.length}</b><span>doses atrasadas agora</span></div></div></div>`;
}
/* gráfico de barras simples (por mês): empilhado ou lado a lado */
function rpGraf(rot,series,empilha){
  const tot=rot.map((_,i)=>empilha?series.reduce((t,s)=>t+(s.v[i]||0),0):Math.max(0,...series.map(s=>s.v[i]||0))),mx=Math.max(1,...tot),H=150;
  const col=i=>empilha?`<div style="display:flex;flex-direction:column-reverse;width:60%;max-width:46px;margin:0 auto">${series.map(s=>s.v[i]?`<div title="${esc(s.n)}: ${s.v[i]}" style="height:${Math.round(s.v[i]/mx*H)}px;background:${s.c};color:#fff;font-size:11px;text-align:center;overflow:hidden">${s.v[i]}</div>`:"").join("")}</div>`
    :`<div style="display:flex;gap:3px;align-items:flex-end;justify-content:center">${series.map(s=>`<div title="${esc(s.n)}: ${s.v[i]||0}" style="width:16px;height:${Math.round((s.v[i]||0)/mx*H)}px;background:${s.c}"></div>`).join("")}</div>`;
  return `<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:12px;margin-bottom:6px">${series.map(s=>`<span><span style="display:inline-block;width:10px;height:10px;background:${s.c};margin-right:4px"></span>${esc(s.n)}</span>`).join("")}</div>
   <div style="display:flex;align-items:flex-end;gap:4px;height:${H+36}px;border-bottom:1px solid var(--line);overflow-x:auto">${rot.map((r,i)=>`<div style="flex:1;min-width:38px;text-align:center"><div style="font-size:11px;color:var(--mute)">${tot[i]||""}</div>${col(i)}</div>`).join("")}</div>
   <div style="display:flex;gap:4px">${rot.map(r=>`<div style="flex:1;min-width:38px;text-align:center;font-size:11px;color:var(--mute)">${esc(r)}</div>`).join("")}</div>`;
}
const rpMesRot=ym=>["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][+ym.slice(5)-1]+"/"+ym.slice(2,4);
const rpMeses=(fimYm,n)=>Array.from({length:n},(_,i)=>addMesesIso(fimYm+"-01",i-n+1).slice(0,7));
const rpAtivoEm=(r,d)=>!!(r.entrada&&r.entrada<=d&&(r.saida?r.saida>d:["Ativo","Hospitalizado",undefined,""].includes(r.sit)));
/* ---------- Conformidade documental: quadro semáforo ---------- */
const RP_SEM_N=12;
function rpSemaforo(D){
  const n=D.at.length,h=D.h,P=xmcfg("pres"),esc12=addDaysIso(h,-365);
  const semResp=D.at.filter(r=>!(r.resp&&r.resp.nome)).length,semGrau=D.at.filter(r=>![1,2,3].includes(+r.grau)).length,incomp=D.at.filter(r=>!D.completo(r)).length;
  const semPaisi=D.at.filter(r=>!D.paisi[r.id]).length,paisiVelho=D.at.filter(r=>D.paisi[r.id]&&(D.paisi[r.id].atualizadoEm||"")<addDaysIso(h,-730)).length;
  const vac=(P.vacinas||[]).filter(x=>D.vac.has(x.res)),vac30=vac.filter(x=>x.prox&&x.prox>=h&&x.prox<=addDaysIso(h,30)).length,semVac=D.at.filter(r=>!D.vac.has(r.id)).length;
  const pia=r=>r.plano&&(r.plano.objetivos||"").trim(),semPia=D.at.filter(r=>!pia(r)).length,piaVenc=D.at.filter(r=>pia(r)&&r.plano.revisao&&r.plano.revisao<h).length;
  const escs=P.escalas||[],avaliados=D.at.filter(r=>escs.some(x=>x.res===r.id&&(x.data||"")>=esc12)).length,nenhuma=D.at.filter(r=>!escs.some(x=>x.res===r.id)).length;
  const semPresc=D.at.filter(r=>!D.medsAt(r).length).length,recRen=D.recUlt.filter(x=>x.val&&x.val<=addDaysIso(h,30)).length;
  const oc=xs("ocor2").filter(o=>(o.data||"").startsWith(RDCP.ym)),ocRdc=oc.filter(o=>OCO_RDC.includes(o.tipo)).length;
  const docs=podeVer("docs")&&typeof dvAll==="function"?dvAll():null,estr=docs?docs.filter(d=>/alvar|avcb|bombeiro|planta|habite|licen/i.test((d.nome||"")+" "+(d.tipo||""))):null;
  const estrVenc=estr?estr.filter(d=>{try{return dvInfo(d).dias<0}catch(e){return false}}).length:0;
  const fotos=D.at.filter(r=>typeof xrFoto==="function"&&xrFoto(r.id)).length;
  const pops=podeVer("docs")?(xmcfg("docs").pops||[]):null;
  const card=xs("cardapio"),d7=Array.from({length:7},(_,i)=>addDaysIso(h,-i)),dias6=d7.filter(d=>new Set(card.filter(c=>c.data===d).map(c=>c.refeicao)).size>=6).length;
  let ex=null,eq=null;try{ex=rdcExigido();eq=rdcEscalados(h,buildShifts())}catch(e){console.error(e)}
  const rt=cgLista().filter(c=>c.rt).map(c=>c.nome),rtOk=rt.length&&integList().some(i=>ativoEm(i)&&rt.some(c=>estNorm(cargoDe(i))===estNorm(c)));
  const S=(cond,cor)=>cond?cor:"verde";
  return [
    ["Art. 33","Registro do residente",`${semResp}/${n} sem responsável · ${semGrau} sem grau · ${incomp} com cadastro incompleto`,semResp||semGrau?"vermelho":incomp?"amarelo":"verde",["lista","Fichas dos residentes"]],
    ["Art. 36-37","Plano de Atenção à Saúde (PAISI)",`${semPaisi}/${n} sem PAISI · ${paisiVelho} feitos há mais de 2 anos`,semPaisi?"vermelho":paisiVelho?"amarelo":"verde",["paisi","Abrir Plano de Atenção (PAISI)"]],
    ["Art. 39","Vacinação",`${semVac}/${n} sem registro · ${vac30} dose(s) vencendo em 30 dias`,semVac?"vermelho":vac30?"amarelo":"verde",null],
    ["PIA","Plano Individual de Atendimento (boa prática)",`${semPia}/${n} sem plano terapêutico · ${piaVenc} com revisão vencida`,semPia?"vermelho":piaVenc?"amarelo":"verde",null],
    ["Art. 38","Avaliação multidimensional",`${avaliados}/${n} com avaliação nos últimos 12 meses · ${nenhuma} sem nenhuma`,nenhuma===n&&n?"vermelho":avaliados<n?"amarelo":"verde",["perfil","Ver avaliações"]],
    ["Art. 40","Medicação",`${semPresc} sem prescrição · ${D.atrasadas.length} dose(s) atrasada(s) agora · ${recRen} receita(s) vencida(s) ou a renovar em 30 dias`,D.atrasadas.length?"vermelho":semPresc||recRen?"amarelo":"verde",null],
    ["Art. 55/58/60","Indicadores mensais, eventos sentinela e notificação",`${oc.length} ocorrência(s) no mês · ${ocRdc} de acompanhamento obrigatório (quedas, lesão por pressão, diarreia...)`,ocRdc?"amarelo":"verde",null],
    ["Art. 16","Estrutura física",estr==null?"sem acesso a Documentos":estr.length?`${estr.length} documento(s) de estrutura (alvará, AVCB, planta) · ${estrVenc} vencido(s)`:"nenhum documento de estrutura cadastrado (alvará, AVCB, planta)",estr==null||!estr.length?"cinza":estrVenc?"vermelho":"verde",null],
    ["Art. 34","Identificação visual",`${fotos}/${n} residentes com foto no cadastro · placas e sinalização: verificação manual`,!n?"cinza":fotos===n?"verde":"amarelo",null],
    ["Art. 41/46/47/52","POPs (geral, específicos, segurança)",pops==null?"sem acesso a Documentos":`${pops.length} POP(s) cadastrado(s)`,pops==null?"cinza":pops.length?"verde":"vermelho",null],
    ["Art. 44","Alimentação (6 refeições)",card.length?`${dias6}/7 dias da última semana com as 6 refeições no cardápio`:"cardápio não cadastrado — verificação manual",!card.length?"cinza":dias6===7?"verde":"amarelo",null],
    ["Art. 18","Recursos humanos",`${cgLista().length} cargo(s) · responsável técnico ${rtOk?"definido":"não definido"} · equipe mínima hoje: ${ex&&eq?`dia ${eq.dia.length}/${ex.dia}, noite ${eq.noite.length}/${ex.noite}`:"confira a escala"}`,!rtOk||(ex&&eq&&(eq.dia.length<ex.dia||eq.noite.length<ex.noite))?"vermelho":"verde",null]];
}
const RP_COR={verde:"#2e7d32",amarelo:"#e0a100",vermelho:"#c62828",cinza:"#bdbdbd"};
function rpDocumental(D){
  const I=rpSemaforo(D),n=D.at.length,P=xmcfg("pres"),h=D.h,dot=c=>`<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${RP_COR[c]}"></span>`;
  const pia=D.at.filter(r=>r.plano&&(r.plano.objetivos||"").trim()).length,paisi=D.at.filter(r=>D.paisi[r.id]).length,ambos=D.at.filter(r=>D.paisi[r.id]&&r.plano&&(r.plano.objetivos||"").trim()).length;
  const g=k=>D.at.filter(r=>+r.grau===k).length,semGrau=D.at.filter(r=>![1,2,3].includes(+r.grau)).length,semResp=D.at.filter(r=>!(r.resp&&r.resp.nome)).length;
  const pops=podeVer("docs")?(xmcfg("docs").pops||[]):null,vac=(P.vacinas||[]).filter(x=>D.vac.has(x.res)),prox=vac.filter(x=>x.prox&&x.prox>=h).sort((a,b)=>a.prox.localeCompare(b.prox));
  let mi=null;try{mi=typeof indMes==="function"?indMes(RDCP.ym):null}catch(e){console.error(e)}
  const oc=xs("ocor2").filter(o=>(o.data||"").startsWith(RDCP.ym)).sort((a,b)=>(a.data||"").localeCompare(b.data||""));
  const sec=(t,s,c)=>`<div class="rp-sec" style="--c:${c}"><b>${t}</b><div>${s}</div></div>`;
  return sec("Conformidade documental RDC 502","Situação acumulada, para auditoria","#1565c0")+
  `<div class="card"><h3 style="margin-top:0">Quadro semáforo · Conformidade RDC 502</h3><div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;margin-bottom:8px">${[["verde","conforme"],["amarelo","atenção"],["vermelho","não conforme"],["cinza","sem verificação automática"]].map(([c,l])=>`<span>${dot(c)} ${l}</span>`).join("")}</div>
   <div class="wrap"><table><thead><tr><th></th><th>Item</th><th>Descrição</th><th>Indicador</th><th>Ação</th></tr></thead><tbody>${I.map(([a,t,ind,c,ac])=>`<tr><td>${dot(c)}</td><td style="white-space:nowrap"><b>${esc(a)}</b></td><td>${esc(t)}</td><td>${esc(ind)}</td><td>${ac?`<button class="b sec sm" data-rpac="${ac[0]}">${esc(ac[1])} →</button>`:"—"}</td></tr>`).join("")}</tbody></table></div>
   <p class="sub" style="margin:8px 0 0">Os artigos são indicados para consulta. Confira sempre o texto da RDC 502/2021 vigente.</p></div>
  <div class="rp-g2"><div class="card"><h3 style="margin-top:0">Planos do residente</h3><div class="sub">${n} residentes ativos · PAISI · PIA (plano terapêutico, boa prática)</div>
     <div class="rp-l" style="margin-top:8px"><span>PAISI</span><span>${paisi}/${n} (${rpFmt(rpPct(paisi,n))})</span></div>${rpBar(rpPct(paisi,n),"#2e7d32")}${n-paisi?`<span class="cc-chip al">${n-paisi} sem registro</span>`:""}
     <div class="rp-l" style="margin-top:8px"><span>PIA</span><span>${pia}/${n} (${rpFmt(rpPct(pia,n))})</span></div>${rpBar(rpPct(pia,n),"#1565c0")}${n-pia?`<span class="cc-chip al">${n-pia} sem registro</span>`:""}
     <div class="callout" style="margin-top:10px"><b>${ambos}/${n}</b> com PAISI e PIA em dia.</div></div>
   <div class="card"><h3 style="margin-top:0">Cadastro e documentação</h3><div class="sub">${n} residentes ativos</div>
     <div class="rp-big" style="margin-top:8px"><div><b>${g(1)}</b><span>Grau I</span></div><div><b>${g(2)}</b><span>Grau II</span></div><div><b>${g(3)}</b><span>Grau III</span></div></div>
     <div style="margin-top:8px">${semGrau?`<span class="cc-chip av">${semGrau} sem grau classificado</span>`:""}${semResp?`<span class="cc-chip al">${semResp} sem responsável legal</span>`:""}${D.at.filter(r=>!D.contrato.has(r.id)).length?`<span class="cc-chip av">${D.at.filter(r=>!D.contrato.has(r.id)).length} sem contrato registrado</span>`:""}</div></div>
   <div class="card"><h3 style="margin-top:0">POPs</h3>${pops==null?`<div class="empty">Seu perfil não vê Documentos.</div>`:pops.length?pops.slice(0,12).map(p=>`<div class="rp-l"><span>${esc(p.titulo||"")}</span><span class="sub">${esc(p.area||"")}${p.versao?" · v"+esc(p.versao):""}</span></div>`).join(""):`<div class="empty">Sem POPs cadastrados. Eles ficam em Documentos → POPs e protocolos.</div>`}</div>
   <div class="card"><h3 style="margin-top:0">Vacinação</h3>${vac.length?`<div class="rp-big"><div><b>${D.at.filter(r=>D.vac.has(r.id)).length}/${n}</b><span>residentes com registro</span></div><div><b>${vac.length}</b><span>doses registradas</span></div><div><b>${prox.filter(x=>x.prox<=addDaysIso(h,30)).length}</b><span>próximas doses em 30 dias</span></div></div>${prox.slice(0,6).map(x=>`<div class="rp-l"><span>${esc(resNomeDe(x.res))} · ${esc(x.vac||"")}</span><span>${esc(brDate(x.prox))}</span></div>`).join("")}`:`<div class="empty">Sem registros de vacinação. Registre em Prontuário → Vacinas e campanhas.</div>`}</div></div>`+
  sec("Indicadores do mês",`Mês de referência: ${esc(rpMesRot(RDCP.ym))} (troque no seletor do topo)`,"#6a1b9a")+
  `<div class="rp-g2"><div class="card"><h3 style="margin-top:0">Indicadores mensais</h3><div class="sub">Taxa por 1.000 residentes-dia${mi?` · ${mi.rd} residentes-dia no mês`:""}</div>
     ${mi?Object.entries(mi.evt).map(([k,v])=>`<div class="rp-l"><span>${esc(k)}</span><span><b class="${v?"rp-no":""}">${v}</b>${mi.rd?` <span class="sub">(${(v/mi.rd*1000).toFixed(2).replace(".",",")}‰)</span>`:""}</span></div>`).join(""):`<div class="empty">Sem dados.</div>`}</div>
   <div class="card"><h3 style="margin-top:0">Eventos sentinela e ocorrências</h3><div class="sub">Registradas em Cuidados e rotina → Ocorrências</div>
     ${oc.length?oc.map(o=>`<div class="rp-l"><span>${esc(brDate(o.data||""))} · <b>${esc(o.tipo||"")}</b> · ${esc(resNomeDe(o.res))}</span><span class="${o.grav==="grave"?"rp-no":o.grav==="moderada"?"rp-at":""}">${esc(o.grav||"")}</span></div>`).join(""):`<div class="empty">Nenhuma ocorrência registrada no mês.</div>`}</div></div>`;
}
/* ---------- Perfil: avaliações por domínio, residentes hoje e evolução mensal ---------- */
const RP_DOM=[["Dependência funcional","Escala de Katz / Barthel",["katz","barthel"]],["Fragilidade","IVCF-20",["ivcf"]],["Cognição","Mini-Exame do Estado Mental (MEEM)",["meem"]],["Humor","Escala de depressão geriátrica (GDS-15)",["gds"]],["Nutrição","MNA (completa ou triagem)",["mna","mnasf"]],["Risco de queda","Escala de Downton",["downton"]],["Risco de lesão por pressão","Escala de Braden",["braden"]]];
function rpPerfil(D){
  const n=D.at.length,h=D.h,E=xmcfg("pres").escalas||[],a12=addDaysIso(h,-365),podeReg=podeEd("pres");
  const dom=RP_DOM.map(([t,s,ks])=>{const ult=D.at.map(r=>E.filter(x=>x.res===r.id&&ks.includes(x.escala)).reverse().sort((a,b)=>(b.data||"").localeCompare(a.data||""))[0]).filter(Boolean);
    const cl={};ult.forEach(x=>cl[x.classe]=(cl[x.classe]||0)+1);return{t,s,ks,n:ult.length,cl,velho:ult.filter(x=>(x.data||"")<a12).length}});
  const comAlguma=dom.filter(d=>d.ks.length);
  const idades=D.at.map(r=>idadeDe(r.nasc)).filter(x=>x!==""&&Number.isFinite(x));
  const bar=(L,cor)=>L.map(([k,v])=>`<div class="rp-l" style="border:0;padding:3px 0"><span>${esc(k)}</span><span><b>${v}</b> <span class="sub">${rpFmt(rpPct(v,n))}</span></span></div>${rpBar(rpPct(v,n),cor)}`).join("");
  const faixa=i=>i===""||!Number.isFinite(i)?"Sem data de nascimento":i<60?"menos de 60":i<65?"60 a 64":i<75?"65 a 74":i<85?"75 a 84":"85 ou mais";
  const FX=["menos de 60","60 a 64","65 a 74","75 a 84","85 ou mais"],cnt=(f,ks)=>ks.map(k=>[k,D.at.filter(r=>f(r)===k).length]);
  const sexo=r=>r.sexo==="Feminino"||r.sexo==="Masculino"?r.sexo:"Não informado",grau=r=>GRAU_CURTO[r.grau]||"Sem classificação";
  // evolução mensal: situação no último dia de cada mês
  const M=rpMeses(h.slice(0,7),12),fimM=ym=>{const f=mesFimIso(ym);return f>h?h:f},ativos=ym=>resAll().filter(r=>rpAtivoEm(r,fimM(ym)));
  const dims={grau:[["Grau I","#81c784"],["Grau II","#e0a100"],["Grau III","#c62828"],["Sem classificação","#bdbdbd"]].map(([k,c])=>({n:k,c,f:r=>grau(r)===k})),
    sexo:[["Feminino","#ec407a"],["Masculino","#1e88e5"],["Não informado","#bdbdbd"]].map(([k,c])=>({n:k,c,f:r=>sexo(r)===k})),
    faixa:[...FX,"Sem data de nascimento"].map((k,i)=>({n:k,c:["#90caf9","#64b5f6","#42a5f5","#1e88e5","#1565c0","#bdbdbd"][i],f:r=>faixa(idadeDe(r.nasc))===k}))};
  const dm=dims[RDCP.evo]||dims.grau;
  return `<div class="card" style="background:#f3f8ff"><div>Residentes ativos com avaliação registrada: ${comAlguma.map(d=>`<b>${esc(d.t.toLowerCase())}</b> ${rpFmt(rpPct(d.n,n))}`).join(" · ")}</div>
    ${comAlguma.filter(d=>d.n<n).map(d=>`<div class="rp-l"><span><b>${n-d.n}</b> sem ${esc(d.s)} (${esc(d.t.toLowerCase())})</span>${podeReg?`<button class="b sec sm" data-rpesc>Registrar →</button>`:""}</div>`).join("")}</div>
   <div class="rp-sec" style="--c:#1565c0"><b>Avaliações por domínio</b><div>A escala usada em cada domínio, quantos foram avaliados e o resultado da última avaliação</div></div>
   <div class="card"><div class="wrap"><table><thead><tr><th>Domínio</th><th>Residentes avaliados</th><th>Faixa da última avaliação</th><th class="n">Há mais de 12 meses</th><th></th></tr></thead><tbody>${dom.map(d=>`<tr><td><b>${esc(d.t)}</b><div class="sub">${esc(d.s)}</div></td>
    <td>${d.n?`<b>${d.n}</b> de ${n} (${rpFmt(rpPct(d.n,n))})${rpBar(rpPct(d.n,n),"#1565c0")}`:`<span class="pill">Sem registro</span>`}</td><td>${Object.keys(d.cl).length?esc(Object.entries(d.cl).map(([k,v])=>`${k} (${v})`).join(", ")):"—"}</td><td class="n">${d.n?d.velho:"—"}</td>
    <td>${podeReg&&d.ks.length?`<button class="b sec sm" data-rpesc>Registrar</button>`:""}</td></tr>`).join("")}</tbody></table></div></div>
   <div class="rp-sec" style="--c:#1565c0"><b>Residentes ativos hoje</b><div>Sexo, idade, grau de dependência e faixa etária registrados no cadastro</div></div>
   <div class="card rp-g2" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))"><div><div class="sub">IDADE MÉDIA</div><div style="font-size:26px;font-weight:700">${idades.length?(idades.reduce((a,b)=>a+b,0)/idades.length).toFixed(1).replace(".",","):"—"} anos</div><div class="sub">${idades.length?`de ${Math.min(...idades)} a ${Math.max(...idades)} anos · `:""}${n} residentes</div>
     <div class="sub" style="margin-top:10px">SEXO</div>${bar(cnt(sexo,["Feminino","Masculino","Não informado"]).filter(x=>x[1]||x[0]!=="Não informado"),"#1565c0")}</div>
    <div><div class="sub">GRAU DE DEPENDÊNCIA</div>${bar(cnt(grau,["Grau I","Grau II","Grau III","Sem classificação"]),"#1565c0")}</div>
    <div><div class="sub">FAIXA ETÁRIA</div>${bar(cnt(r=>faixa(idadeDe(r.nasc)),[...FX,...(D.at.some(r=>!r.nasc)?["Sem data de nascimento"]:[])]),"#1565c0")}</div></div>
   <div class="rp-sec" style="--c:#1565c0"><b>Evolução mensal</b><div>Situação no último dia de cada mês, nos últimos 12 meses</div></div>
   <div class="card"><div class="row" style="margin-bottom:10px">${[["grau","Grau"],["sexo","Sexo"],["faixa","Faixa etária"]].map(([k,l])=>`<button class="b ${(RDCP.evo||"grau")===k?"":"sec"} sm" style="flex:none" data-rpevo="${k}">${l}</button>`).join("")}</div>
    ${rpGraf(M.map(rpMesRot),dm.map(s=>({n:s.n,c:s.c,v:M.map(ym=>ativos(ym).filter(s.f).length)})).filter(s=>s.v.some(Boolean)),true)}
    <p class="sub" style="margin-top:8px">Montado a partir das datas de entrada e saída do cadastro. O grau e o sexo são os de hoje.</p></div>`;
}
/* ---------- Admissões e saídas: período de 3, 6 ou 12 meses ---------- */
function rpAdmissoes(){
  const h=hojeIso(),per=RDCP.per||12,M=rpMeses(h.slice(0,7),per),ini=M[0]+"-01",L=resAll().filter(r=>r.nome),cap=typeof capacidadeCasa==="function"?capacidadeCasa():0;
  const fimM=ym=>{const f=mesFimIso(ym);return f>h?h:f},rot=M.map((ym,i)=>i===M.length-1?`01–${h.slice(8)}/${h.slice(5,7)}`:rpMesRot(ym));
  const ent=L.filter(r=>r.entrada&&r.entrada>=ini&&r.entrada<=h),sai=L.filter(r=>r.saida&&r.saida>=ini&&r.saida<=h);
  const dIni=addDaysIso(ini,-1),noIni=L.filter(r=>rpAtivoEm(r,dIni)),hoje=resAtivos().length,ficaram=noIni.filter(r=>resAtivo(r)).length;
  const perm=r=>r.entrada&&r.saida?Math.max(0,daysBetweenIso(r.entrada,r.saida)):null;
  const Mot=(xmcfg("res").motivos||[]),motivo=r=>{const m=Mot.filter(x=>x.res===r.id).slice(-1)[0];return m?m.tipo:r.sit==="Óbito"?"Óbito":"Não informado"};
  const mc={};sai.forEach(r=>{const k=motivo(r);mc[k]=(mc[k]||0)+1});
  const ps=sai.map(perm).filter(x=>x!=null).sort((a,b)=>a-b),med=ps.length?ps[Math.floor((ps.length-1)/2)]:null;
  const noMes=(l,k)=>M.map(ym=>l.filter(r=>(r[k]||"").startsWith(ym)).length);
  const faixaP=[["até 7 dias",0,7,"#ffe0b2"],["8 a 30 dias",8,30,"#ffb74d"],["31 a 180 dias",31,180,"#fb8c00"],["mais de 180 dias",181,1e9,"#e65100"]];
  const linhas=M.map(ym=>{const a=ym+"-01",f=fimM(ym),i0=L.filter(r=>rpAtivoEm(r,addDaysIso(a,-1)));return{ym,ini:i0.length,adm:L.filter(r=>(r.entrada||"").startsWith(ym)).length,sai:L.filter(r=>(r.saida||"").startsWith(ym)).length,obi:L.filter(r=>(r.saida||"").startsWith(ym)&&r.sit==="Óbito").length,fim:L.filter(r=>rpAtivoEm(r,f)).length,fic:i0.filter(r=>rpAtivoEm(r,f)).length}});
  const k=(i,v,s,l)=>`<div class="rp-k">${ic(i)}<div><b>${v}</b><div class="sub">${s}</div><span>${l}</span></div></div>`;
  return `<div class="row" style="margin-bottom:6px"><span class="sub" style="align-self:center;flex:none">Período</span>${[3,6,12].map(p=>`<button class="b ${per===p?"":"sec"} sm" style="flex:none" data-rpper="${p}">${p} meses</button>`).join("")}</div>
   <div class="sub" style="margin-bottom:8px">De ${esc(brDate(ini))} a ${esc(brDate(h))}. Admissão pela data de entrada; saída pela data informada no cadastro.${resAtivos().filter(r=>!r.entrada).length?` <b>${resAtivos().filter(r=>!r.entrada).length} residente(s) ativo(s) sem data de entrada</b> não entram no histórico: preencha na ficha cadastral.`:""}</div>
   <div class="card rp-kpi">${k("users",ent.length,`${ent.filter(resAtivo).length} continuam ativos`,"Admissões")}${k("undo",sai.length,`${sai.filter(r=>r.sit==="Óbito").length} por óbito`,"Saídas")}${k("merge",(hoje-noIni.length>=0?"+":"")+(hoje-noIni.length),`${noIni.length} em ${esc(brDate(dIni))} → ${hoje} hoje`,"Saldo")}${k("heart",noIni.length?rpFmt(rpPct(ficaram,noIni.length)):"—",`${ficaram} de ${noIni.length} residentes`,"Permanecem desde "+esc(brDate(dIni)))}${cap?k("home",rpFmt(rpPct(hoje,cap)),`${hoje}/${cap} vagas`,"Ocupação hoje"):""}</div>
   <div class="rp-g2" style="grid-template-columns:2fr 1fr"><div class="card"><h3 style="margin-top:0">Admissões e saídas por mês</h3>${rpGraf(rot,[{n:"Admissões",c:"#1e88e5",v:noMes(L,"entrada")},{n:"Saídas",c:"#fb8c00",v:noMes(L,"saida")}],false)}</div>
    <div class="card"><h3 style="margin-top:0">Motivo das saídas</h3>${sai.length?Object.entries(mc).sort((a,b)=>b[1]-a[1]).map(([m,v])=>`<div class="rp-l" style="border:0"><span>${esc(m)}</span><span><b>${v}</b> <span class="sub">${rpFmt(rpPct(v,sai.length))}</span></span></div>${rpBar(rpPct(v,sai.length),"#fb8c00")}`).join("")+`<div class="sub" style="margin-top:6px">Permanência mediana de quem saiu: ${med==null?"—":med+" dias"}. O motivo vem de Residentes → Ex-residentes e motivos.</div>`:`<div class="empty">Nenhuma saída no período.</div>`}</div></div>
   <div class="rp-g2"><div class="card"><h3 style="margin-top:0">Tempo de permanência de quem saiu</h3>${rpGraf(rot,faixaP.map(([n,a,b,c])=>({n,c,v:M.map(ym=>sai.filter(r=>(r.saida||"").startsWith(ym)&&perm(r)!=null&&perm(r)>=a&&perm(r)<=b).length)})),true)}</div>
    <div class="card"><h3 style="margin-top:0">Admitidos no período: situação hoje</h3>${rpGraf(rot,[["Continuam ativos","#1e88e5",r=>resAtivo(r)],["Saíram com até 7 dias","#ffcc80",r=>!resAtivo(r)&&perm(r)!=null&&perm(r)<=7],["Saíram com mais de 7 dias","#fb8c00",r=>!resAtivo(r)&&(perm(r)==null||perm(r)>7)]].map(([n,c,f])=>({n,c,v:M.map(ym=>ent.filter(r=>r.entrada.startsWith(ym)&&f(r)).length)})),true)}</div></div>
   <div class="card"><h3 style="margin-top:0">Mês a mês</h3><div class="wrap"><table><thead><tr><th>Mês</th><th class="n">Início</th><th class="n">Admissões</th><th class="n">Saídas</th><th class="n">Óbitos</th><th class="n">Fim</th><th class="n">Permaneceram do início</th></tr></thead><tbody>
    ${linhas.map(x=>`<tr><td>${esc(rpMesRot(x.ym))}</td><td class="n">${x.ini}</td><td class="n">${x.adm}</td><td class="n">${x.sai}</td><td class="n">${x.obi}</td><td class="n">${x.fim}</td><td class="n">${x.fic} (${x.ini?rpFmt(rpPct(x.fic,x.ini)):"—"})</td></tr>`).join("")}</tbody></table></div></div>`;
}
ROD_PG.rdc={
  sub:"Execução do dia e conformidade documental da casa. Os números saem dos registros feitos pela equipe no sistema.",
  html(){
    const D=rpDados(),A=rpAdocao(D);let pend=[];try{pend=rpSemaforo(D).filter(x=>x[3]==="vermelho"||x[3]==="amarelo")}catch(e){console.error(e)}
    let corpo;try{corpo=RDCP.tab==="doc"?rpDocumental(D):RDCP.tab==="perfil"?rpPerfil(D):RDCP.tab==="adm"?rpAdmissoes():rpOperacional(D)}catch(e){console.error(e);corpo=`<div class="card"><div class="empty">Não foi possível montar esta aba (algum registro está num formato inesperado): ${esc(e.message)}</div></div>`}
    return `<div class="card"><div class="row" style="align-items:flex-end"><div style="flex:none"><label>Mês de referência</label><input type="month" id="rpym" value="${esc(RDCP.ym)}" style="width:180px"></div><button class="b sec" id="rpat" style="flex:none">Atualizar</button><span class="sub" style="align-self:center">Atualizado às ${esc(agoraHM())}. A data das contas “de hoje” é sempre hoje; o mês vale para evoluções, eventos e admissões.</span></div></div>
     <div class="card rp-kpi">${[["users",D.at.length,"Residentes ativos"],["pill",D.at.reduce((t,r)=>t+D.medsAt(r).length,0),"Medicamentos cadastrados"],["check",`${rpFmt(rpPct(D.dadas,D.sl.length))} <small style="font-size:13px">${D.dadas}/${D.sl.length}</small>`,"Doses administradas hoje"],["heart",`${rpFmt(rpPct(new Set(D.vit8.map(x=>x.res)).size,D.at.length))} <small style="font-size:13px">${new Set(D.vit8.map(x=>x.res)).size}/${D.at.length}</small>`,"Sinais vitais — últimas 8h"]].map(([i,v,l])=>`<div class="rp-k">${ic(i)}<div><b>${v}</b><span>${l}</span></div></div>`).join("")}</div>
     <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Uso do sistema pela equipe</h3><span class="pill" style="background:${rpCor(A.score)};color:#fff">Nota geral: ${rpFmt(A.score)}</span></div>
      <div class="rp-ad" style="margin-top:10px">${A.C.map(([t,i,p,l1,l2])=>`<div class="rp-a" style="--c:${rpCor(p)}"><h5>${ic(i)} ${t}</h5><b>${rpFmt(p)}</b><div>${esc(l1)}</div><i>${esc(l2)}</i></div>`).join("")}</div>${rpBar(A.score)}</div>
     <div class="rp-tabs">${RDCP_TABS.map(([k,l,i])=>`<button data-rptab="${k}" class="${RDCP.tab===k?"on":""}">${ic(i)}${l}${k==="doc"&&pend.length?` <span class="pill s-falta">${pend.length}/${RP_SEM_N}</span>`:""}</button>`).join("")}</div>${corpo}`;
  },
  bind(){
    document.querySelectorAll("[data-rptab]").forEach(b=>b.onclick=()=>{RDCP.tab=b.dataset.rptab;go(ROUTE,true)});
    const y=$("rpym");if(y)y.onchange=()=>{if(/^\d{4}-\d{2}$/.test(y.value)){RDCP.ym=y.value;go(ROUTE,true)}};
    const a=$("rpat");if(a)a.onclick=()=>go(ROUTE,true);
    document.querySelectorAll("[data-rpfi]").forEach(b=>b.onclick=()=>openResidente(b.dataset.rpfi));
    document.querySelectorAll("[data-rppz]").forEach(b=>b.onclick=()=>paisiAbrir(b.dataset.rppz));
    if(RDCP.tab==="op")_rdcEquipe.bind();
    document.querySelectorAll("[data-rpper]").forEach(b=>b.onclick=()=>{RDCP.per=+b.dataset.rpper;go(ROUTE,true)});
    document.querySelectorAll("[data-rpevo]").forEach(b=>b.onclick=()=>{RDCP.evo=b.dataset.rpevo;go(ROUTE,true)});
    document.querySelectorAll("[data-rpesc]").forEach(b=>b.onclick=()=>{if(typeof xpEscalaForm==="function")xpEscalaForm()});
    document.querySelectorAll("[data-rpac]").forEach(b=>b.onclick=()=>{const k=b.dataset.rpac;
      if(k==="perfil"){RDCP.tab="perfil";go(ROUTE,true)}
      else if(k==="paisi"){if(typeof ccEscolheRes==="function")ccEscolheRes("Plano de Atenção (PAISI)",paisiAbrir);else go("pres")}
      else if(typeof ccRender==="function"){CC.pag="res";CC.sel="";go("home")}else go("res")});
  }
};
