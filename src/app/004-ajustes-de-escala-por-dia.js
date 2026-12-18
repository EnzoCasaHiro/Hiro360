/* ======================== ajustes de escala por dia (folga / escala lançada) ======================== */
const escalaEx=()=>[...((S.config.escalaEx&&S.config.escalaEx.itens)||[]),...Object.keys(S.config).filter(k=>/^esc_\d{4}$/.test(k)).flatMap(k=>S.config[k].itens||[])].sort((a,b)=>(a.em||"").localeCompare(b.em||""));
// ajustes antigos ficavam em um único documento; ao alterar, passam para um documento por ano
function escMigra(){
  const leg=(S.config.escalaEx&&S.config.escalaEx.itens)||[];if(!leg.length)return;
  const por={};leg.forEach(e=>{const y=e.de.slice(0,4);(por[y]=por[y]||[]).push(e)});
  Object.entries(por).forEach(([y,l])=>{const at=(S.config["esc_"+y]&&S.config["esc_"+y].itens)||[];put("config","esc_"+y,{itens:[...at,...l]})});
  put("config","escalaEx",{itens:[]});
}
function escMutate(fn){escMigra();mutaAno("esc_","de",escalaEx(),fn)}
function ajusteDe(igId,iso){
  const l=escalaEx();for(let k=l.length-1;k>=0;k--){const a=l[k];if(a.uid===igId&&a.de<=iso&&iso<=a.ate)return a}
  return null;
}
// diz se o integrante trabalha em `iso` e com qual turno, considerando admissão e ajustes lançados à mão
function escalaDia(ig,iso){
  // antes da admissão e depois do desligamento não há escala, nem com dia de trabalho lançado à mão
  if(ig.admissao&&iso<ig.admissao)return{on:false,turno:null,ajuste:null,antes:true};
  if(ig.desligamento&&iso>ig.desligamento)return{on:false,turno:null,ajuste:null,depois:true};
  const aj=ig.id?ajusteDe(ig.id,iso):null;
  if(aj){
    if(aj.tipo==="folga")return{on:false,turno:null,ajuste:aj};
    const t=+(aj.turno||igNaData(ig,iso).turno)||null;
    return{on:!!t,turno:t,ajuste:aj};
  }
  const g=igNaData(ig,iso);
  if(!g.turno)return{on:false,turno:null,ajuste:null};
  // 12x36: os plantões seguem as batidas (dia sim, dia não); o cadastro só vale quando as batidas não dizem nada
  const f=eh1236(g)?fase1236(ig,g,iso):null;
  return{on:f!=null?f:scheduledOn(g,iso),turno:+g.turno,ajuste:null,...(f!=null?{pelasBatidas:true}:{})};
}
/* Dias em que a pessoa começou um plantão: batida perto da hora de entrada do turno (até 3h antes ou depois).
   A saída do plantão (12h depois) não conta, senão o plantão noturno marcaria os dois dias. */
let PLANT_IDX=null;
function plantaoDias(ig,g){
  if(!ig||ig.uid==null||ig.uid==="")return[];
  if(!PLANT_IDX||Date.now()-PLANT_IDX.em>3000||PLANT_IDX.src!==S.marcacoes){
    const por=new Map();Object.values(S.marcacoes||{}).forEach(m=>{if(!m||m.removida||!m.ts)return;const k=+m.uid,ts=String(m.ts);
      if(!por.has(k))por.set(k,[]);por.get(k).push([ts.slice(0,10),+ts.slice(11,13)*60+ +ts.slice(14,16)])});
    PLANT_IDX={em:Date.now(),src:S.marcacoes,por,dias:new Map()};
  }
  const t=turnosList().find(x=>String(x.no)===String((g||ig).turno));if(!t)return[];
  const ents=[t.texto,...Object.values(t.dias||{})].map(s=>/(\d{1,2}):(\d{2})/.exec(s||"")).filter(Boolean).map(m=>+m[1]*60+ +m[2]);
  if(!ents.length)return[];
  const k=+ig.uid+"|"+ents.join(",");if(PLANT_IDX.dias.has(k))return PLANT_IDX.dias.get(k);
  const set=new Set();(PLANT_IDX.por.get(+ig.uid)||[]).forEach(([d,min])=>{if(ents.some(e=>{const x=Math.abs(min-e);return Math.min(x,1440-x)<=180}))set.add(d)});
  const l=[...set].sort();PLANT_IDX.dias.set(k,l);return l;
}
// parte de um conjunto de dias que caem "no mesmo lado" da alternância de `iso`: true/false quando um lado domina, null quando não dá para saber
function ladoDominante(dias,iso){
  const c=[0,0];dias.forEach(d=>c[((daysBetweenIso(iso,d)%2)+2)%2]++);
  if(c[0]>=3&&c[0]>=3*c[1])return true;if(c[1]>=3&&c[1]>=3*c[0])return false;return null;
}
// 12x36: em `iso` é dia de plantão? Olha os plantões batidos 3 semanas antes e depois; sem data do ciclo no cadastro,
// usa os últimos plantões batidos. Volta null quando as batidas não decidem (aí vale o cadastro).
function fase1236(ig,g,iso){
  const dias=plantaoDias(ig,g);if(!dias.length)return null;
  const a=addDaysIso(iso,-21),b=addDaysIso(iso,21);
  const r=ladoDominante(dias.filter(d=>d>=a&&d<=b),iso);if(r!=null)return r;
  if(g.escalaModo==="ciclo"&&!g.cicloInicio){const u=dias[dias.length-1];return ladoDominante(dias.filter(d=>d>=addDaysIso(u,-42)),iso)}
  return null;
}
// data de um plantão pelas batidas, para preencher o ciclo 12x36 que está sem data
function inicio1236(ig){const d=plantaoDias(ig,ig);if(!d.length)return"";const u=d[d.length-1];return ladoDominante(d.filter(x=>x>=addDaysIso(u,-42)),u)?u:""}
// escala que valia antes de uma mudança (ex.: 44h semanais até 22/10, depois 12x36): ig.escalaHist=[{ate,turno,escalaModo,dias,cicloTrab,cicloFolga,cicloInicio}]
const ESC_CAMPOS=["turno","escalaModo","dias","cicloTrab","cicloFolga","cicloInicio"];
function igNaData(ig,iso){
  const h=(ig&&ig.escalaHist)||[];if(!h.length)return ig;
  const v=h.filter(x=>x.ate&&iso<=x.ate).sort((a,b)=>a.ate.localeCompare(b.ate))[0];
  if(!v)return ig;const o={...ig};ESC_CAMPOS.forEach(k=>o[k]=v[k]);return o;
}
// minutos por semana de uma escala de dias fixos (soma do turno em cada dia marcado); 0 nas outras escalas
function escalaMinSemana(g,tl){
  if(!g||!g.turno||(g.escalaModo&&g.escalaModo!=="semana"))return 0;
  const t=(tl||turnosList()).find(x=>String(x.no)===String(g.turno));if(!t)return 0;
  return(g.dias||[0,1,2,3,4]).reduce((s,w)=>{const r=shiftSummary((t.dias&&t.dias[w])||t.texto);return s+(r?r.min:0)},0);
}
// limite da escala por semana: 44h até 15/12/2026; a partir de 16/12/2026, no máximo 42h
const ESC_42H="2026-12-16";
const escalaLimiteMin=iso=>String(iso||"")>=ESC_42H?42*60:44*60;
// média de minutos por semana de qualquer escala (dias fixos, ciclo, pares/ímpares), para conferir o limite
function escalaMediaSemana(g,tl){
  if(!g||!g.turno)return 0;if(!g.escalaModo||g.escalaModo==="semana")return escalaMinSemana(g,tl);
  const t=(tl||turnosList()).find(x=>String(x.no)===String(g.turno));if(!t)return 0;
  const sem=[0,1,2,3,4,5,6].reduce((s,w)=>{const r=shiftSummary((t.dias&&t.dias[w])||t.texto);return s+(r?r.min:0)},0);
  if(g.escalaModo==="ciclo"){const tr=+g.cicloTrab||1,fo=+(g.cicloFolga??1)||0;return Math.round(sem*tr/(tr+fo))}
  return Math.round(sem/2); // pares/ímpares: dia sim, dia não
}
// texto do erro quando a escala passa do limite daquela data; null se está dentro
// tl: lista de turnos ainda não salva (ao editar os turnos)
// Até 15/12/2026 a 12x36 fica fora do limite de 44h; a partir de 16/12/2026 o limite de 42h vale para todas as escalas.
function escalaAcimaLimite(g,iso,tl){
  if(g&&String(iso||"")<ESC_42H&&eh1236(g))return null;
  // a partir de 16/12/2026 a 6x1 acabou: no máximo 5 dias de trabalho por semana (em média, nos ciclos)
  if(g&&g.turno&&String(iso||"")>=ESC_42H){const md=!g.escalaModo||g.escalaModo==="semana"?(g.dias||[0,1,2,3,4]).length:g.escalaModo==="ciclo"?7*(+g.cicloTrab||1)/((+g.cicloTrab||1)+(+(g.cicloFolga??1)||0)):3.5;
    if(md>5+1e-9)return`A escala tem ${String(Math.round(md*10)/10).replace(".",",")} dias de trabalho por semana. Desde 16/12/2026 a 6x1 não é mais permitida: são no mínimo 2 folgas por semana.`}
  const m=escalaMediaSemana(g,tl),l=escalaLimiteMin(iso),h=x=>String(Math.round(x/6)/10).replace(".",",")+"h";
  return m>l?`A escala soma ${h(m)} por semana${g.escalaModo&&g.escalaModo!=="semana"?" (em média)":""} e o máximo é ${h(l)}${l<44*60?" desde 16/12/2026":""}. Tire um dia de trabalho ou use um turno mais curto.`:null;
}
function escalaNome(g){
  if(!g||!g.turno)return"Sem escala";
  if(eh1236(g))return"12x36";
  if(g.escalaModo==="ciclo")return`Ciclo ${g.cicloTrab||1}x${g.cicloFolga??1}`;
  const dias=(g.dias||[0,1,2,3,4]).slice().sort(),min=escalaMinSemana(g);
  return(min?String(Math.round(min/6)/10).replace(".",",")+"h semanais":"Semanal")+" ("+dias.map(w=>WD_FULL[w].slice(0,3)).join(", ")+")";
}
// 12x36 com turno que não é de plantão (ex.: 9h de segunda a quinta): o previsto de cada plantão sai com as horas do
// turno e a pessoa fica devendo horas que não deve. Plantão de 12x36 tem de 10h a 13h (12h, ou 11h com 1h de intervalo).
function aviso1236Turno(g){
  if(!g||!g.turno||!eh1236(g))return null;
  const t=turnosList().find(x=>String(x.no)===String(g.turno));if(!t)return null;
  const mins=[0,1,2,3,4,5,6].map(w=>{const r=shiftSummary((t.dias&&t.dias[w])||t.texto);return r?r.min:0});
  if(Math.min(...mins)>=600&&Math.max(...mins)<=780)return null;
  const h=m=>Math.floor(m/60)+"h"+(m%60?String(m%60).padStart(2,"0"):""),hs=[...new Set(mins)].sort((a,b)=>b-a).map(h);
  return`A escala é 12x36, mas o turno ${t.no}${t.nome?" ("+t.nome+")":""} tem ${hs.length>1?hs.join(" ou ")+" conforme o dia":hs[0]}: o previsto de cada plantão sai com essas horas e o saldo fica errado. Um plantão de 12x36 tem 12h (ou 11h com 1h de intervalo): escolha ou crie um turno de plantão.`;
}
// trechos do período com a mesma escala, para a folha de ponto mostrar as duas quando houve mudança
function escalasPeriodo(ig,de,ate,rotulo){
  const out=[],nm=rotulo||escalaNome;if(!ig||!de||!ate)return out;
  // só o tempo em que a pessoa trabalhou na casa: da admissão ao desligamento
  if(ig.admissao&&ig.admissao>de)de=ig.admissao;if(ig.desligamento&&ig.desligamento<ate)ate=ig.desligamento;
  for(let d=de;d<=ate;d=addDaysIso(d,1)){const n=nm(igNaData(ig,d)),u=out[out.length-1];if(u&&u.nome===n)u.ate=d;else out.push({nome:n,de:d,ate:d})}
  return out;
}
// texto da escala para a folha de ponto: sempre a do cadastro (turno e dias da escala), que é a do contrato.
// Previsto digitado à mão num dia de troca, dobra ou domingo trabalhado muda o saldo daquele dia, não a escala.
// Se o cadastro estiver errado, corrige-se o turno em Escalas e turnos (ou lança-se a escala que valia antes).
function escalaDaFolha(u,R){
  const ig=(u&&u.ig)||{};if(!ig.id)return{texto:"—",min:0};
  return{texto:escalasTexto(ig,R.start,R.end),min:escalaMinSemana(igNaData(ig,R.end))};
}
function escalasTexto(ig,de,ate){
  const l=escalasPeriodo(ig,de,ate);
  return l.length<=1?(l[0]?l[0].nome:"—"):l.map(x=>`${x.nome} de ${brDate(x.de).slice(0,5)} a ${brDate(x.ate).slice(0,5)}`).join(" · ");
}
// horário do turno de uma escala, para a folha impressa ("08:00 às 12:00 e 13:00 às 17:20"); dias com horário diferente aparecem separados
function escalaHorario(g){
  if(!g||!g.turno)return"";const t=turnosList().find(x=>String(x.no)===String(g.turno));if(!t)return"";
  const ws=g.escalaModo&&g.escalaModo!=="semana"?[0,1,2,3,4,5,6]:(g.dias||[0,1,2,3,4]).slice().sort(),gr=[];
  ws.forEach(w=>{const h=String((t.dias&&t.dias[w])||t.texto||"").split(",").map(p=>p.trim().replace(/\s*-\s*/," às ")).join(" e "),u=gr.find(x=>x.h===h);if(u)u.ws.push(w);else gr.push({h,ws:[w]})});
  return gr.length===1?gr[0].h:gr.map(x=>diasRot(x.ws)+" "+x.h).join("; ");
}
// dias da semana em texto curto: 3 ou mais seguidos viram "Seg a Qui"
function diasRot(ws){
  const n=w=>WD_FULL[w].slice(0,3),runs=[];ws.slice().sort((a,b)=>a-b).forEach(w=>{const u=runs[runs.length-1];if(u&&w===u[u.length-1]+1)u.push(w);else runs.push([w])});
  return runs.map(u=>u.length>=3?n(u[0])+" a "+n(u[u.length-1]):u.map(n).join(", ")).join(", ");
}
// cada escala do período em uma linha, com datas e horário, para a folha de ponto que o integrante assina
function escalasDetalhe(ig,de,ate){
  const nh=g=>{const h=escalaHorario(g),n=h.includes(";")?escalaNome(g).replace(/ \(.*\)$/,""):escalaNome(g);return n+(h?" · "+h:"")};
  return escalasPeriodo(ig,de,ate,nh).map(x=>({de:x.de,ate:x.ate,texto:`${brDate(x.de).slice(0,5)} a ${brDate(x.ate).slice(0,5)}: ${x.nome}`}));
}
const ROW_RE=/^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*?)\s+(\d+)\s+(\d{4})[/-](\d{2})[/-](\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})\s*$/;
function parseRawlog(text){
  const punches=[],divergences=[];
  for(const line of text.split(/\r\n|\r|\n/)){
    if(!line.trim())continue;
    const t=line.trimStart();
    if(t.toUpperCase().startsWith("UDISKLOG"))continue;
    if(t.startsWith("No")&&line.includes("UserId"))continue;
    const m=ROW_RE.exec(line);
    if(!m){divergences.push({kind:"linha_invalida",detail:line.slice(0,120)});continue}
    const[,seq,dev,uid,uname,verify,y,mo,d,hh,mi,ss]=m;
    const ts=new Date(+y,+mo-1,+d,+hh,+mi,+ss);
    if(isNaN(ts.getTime())){divergences.push({kind:"data_invalida",detail:line.slice(0,120)});continue}
    punches.push({seq:+seq,devId:+dev,userId:+uid,uname:uname.trim(),verify:+verify,ts});
  }
  const seen=new Set(),last=new Map();
  for(const p of punches){
    const k=p.devId+":"+p.seq;if(seen.has(k))divergences.push({kind:"seq_duplicado",detail:k});seen.add(k);
    const pv=last.get(p.devId);if(pv!==undefined&&p.seq>pv&&p.seq!==pv+1)divergences.push({kind:"lacuna_sequencial",detail:`${pv} -> ${p.seq}`});
    last.set(p.devId,Math.max(pv||0,p.seq));
  }
  return{punches,divergences};
}
function decodeFile(buf){
  try{return new TextDecoder("utf-8",{fatal:true}).decode(buf)}
  catch(e){try{return new TextDecoder("windows-1252").decode(buf)}catch(e2){return new TextDecoder("iso-8859-1").decode(buf)}}
}
const OK="ok",FALTA="falta",PENDENCIA="pendencia",SEM_ESCALA="sem_escala",FERIADO="feriado";
const periodsFor=(sh,iso)=>sh.porDia[pyWeekday(iso)];
function shiftCrossesMidnight(sh,iso){return periodsFor(sh,iso).some(p=>p.end<=p.start)}
function expectedPeriods(iso,sh){
  const out=[];let prevEnd=null;
  for(const p of periodsFor(sh,iso)){
    let s=combine(iso,p.start),e=combine(iso,p.end);
    if(prevEnd!==null&&s<prevEnd){s=addMinutes(s,1440);e=addMinutes(e,1440)}
    if(e<=s)e=addMinutes(e,1440);
    out.push([s,e]);prevEnd=e;
  }
  return out;
}
function dedupe(punches,cfg){
  const sorted=[...punches].sort((a,b)=>a.ts-b.ts||String(a.rawId).localeCompare(String(b.rawId)));const kept=[],absorbed=[];
  for(const p of sorted){
    if(kept.length&&minutesBetween(kept[kept.length-1].ts,p.ts)<cfg.dupWindowMin){
      const head=kept[kept.length-1];
      if(cfg.dupKeep==="last"){absorbed.push({...head,dupOf:p.rawId});kept[kept.length-1]=p}
      else absorbed.push({...p,dupOf:head.rawId});
    }else kept.push(p);
  }
  return[kept,absorbed];
}
function distance(ts,s,e){if(s<=ts&&ts<=e)return 0;return Math.min(Math.abs(minutesBetween(ts,s)),Math.abs(minutesBetween(ts,e)))}
function sequentialPairs(ps){const pairs=[];for(let i=0;i+1<ps.length;i+=2)pairs.push([ps[i],ps[i+1]]);return[pairs,ps.length%2?ps[ps.length-1]:null]}
function slotTimes(per){const t=[];for(const[a,b] of per){t.push(a.getTime());t.push(b.getTime())}return t}
function bestSkipFit(punchMs,slotMs){
  // punchMs e slotMs já vêm em ordem cronológica; para cada hipótese de slot ausente,
  // mede o desvio total entre as marcações reais e os horários esperados restantes.
  let best=null;
  for(let skip=0;skip<slotMs.length;skip++){
    let dev=0,pi=0;
    for(let si=0;si<slotMs.length;si++){
      if(si===skip)continue;
      dev+=Math.abs(punchMs[pi]-slotMs[si]);pi++;
    }
    if(best===null||dev<best.dev)best={skip,dev};
  }
  return best?best.skip:null;
}
function slotLabel(idx,M){
  const k=Math.floor(idx/2),isStart=idx%2===0;
  if(M===1)return isStart?"a entrada":"a saída";
  if(k===0)return isStart?"a entrada":"a saída para o intervalo";
  if(k===M-1)return isStart?"a volta do intervalo":"a saída";
  return isStart?`a volta do intervalo ${k}`:`a saída para o intervalo ${k+1}`;
}
// tenta montar os pares assumindo que falta exatamente UMA marcação entre as esperadas do turno
// (ex.: esqueceu de bater a volta do almoço, mas bateu certinho a entrada, a saída do almoço e a saída final)
function fitWithOneMissing(ps,per){
  const M=per.length,slotMs=slotTimes(per),punchMs=ps.map(p=>p.ts.getTime());
  if(punchMs.length!==slotMs.length-1)return null;
  const skip=bestSkipFit(punchMs,slotMs);
  if(skip===null)return null;
  const assigned=new Array(slotMs.length).fill(null);
  let pi=0;for(let si=0;si<slotMs.length;si++){if(si===skip)continue;assigned[si]=ps[pi++]}
  const pairs=[];for(let k=0;k<M;k++){const a=assigned[2*k],b=assigned[2*k+1];if(a&&b)pairs.push([a,b])}
  return{pairs,missingLabel:slotLabel(skip,M),missingTime:new Date(slotMs[skip])};
}
function applyDeviations(j,expS,expE,fin,lout,cfg){
  const inD=minutesBetween(expS,fin),outD=minutesBetween(expE,lout);
  const within=Math.abs(inD)<=cfg.tolPerPunchMin&&Math.abs(outD)<=cfg.tolPerPunchMin&&Math.abs(inD)+Math.abs(outD)<=cfg.tolDailyMin;
  // dentro da tolerância: esses minutos não contam nem como atraso nem como extra (nem no banco de horas)
  if(within){if(inD||outD){j.flags.push("tolerancia_art58");j.tolMin=outD-inD}return}
  j.lateMin=Math.max(0,inD);j.earlyLeaveMin=Math.max(0,-outD);j.extraMin=Math.max(0,-inD)+Math.max(0,outD);
}
// saldo do dia para o banco de horas: trabalhado − previsto, tirando os minutos dentro da tolerância (CLT art. 58 §1º).
// Dia com marcação faltando (pendência) fica fora até ser resolvido: a conta com metade das batidas não vale.
function saldoDia(r){
  if(r.status===PENDENCIA)return 0;
  const d=(r.workedMin||0)-(r.expectedMin||0);
  if(r.flags&&r.flags.includes("previsto_manual"))return Math.abs(d)<=10?0:d;
  return r.status===OK?d-(r.tolMin||0):d;
}
// 60 min reais de trabalho noturno valem 68,57 min "computados" (hora de 52min30s). Em turno noturno (12x36 19h-7h, por exemplo)
// o que passa das 5h continua noturno — prorrogação (Súmula 60, II, do TST). Estimativa gerencial; o contador confirma.
function nightMinutes(intervals,prorrog){
  let real=0,pror=0;
  for(const[a,b]of intervals){
    if(!(b>a))continue;
    for(let k=0;k<=2;k++){
      const ws=new Date(a.getFullYear(),a.getMonth(),a.getDate()-1+k,22,0,0),we=new Date(a.getFullYear(),a.getMonth(),a.getDate()+k,5,0,0);
      const ini=Math.max(a,ws),fim=Math.min(b,we);
      if(fim>ini)real+=(fim-ini)/60000;
      if(prorrog&&a<we&&b>we&&b>ws)pror+=(Math.min(b,new Date(a.getFullYear(),a.getMonth(),a.getDate()+k,22,0,0))-we)/60000;
    }
  }
  real=Math.round(real);pror=Math.max(0,Math.round(pror));
  return{real:real+pror,pror,ficta:Math.round((real+pror)*60/52.5)};
}
function newJourney(day,status,shiftNo,extra){
  return Object.assign({day,status,shiftNo,intervals:[],workedMin:0,expectedMin:0,lateMin:0,earlyLeaveMin:0,extraMin:0,tolMin:0,feriadoMin:0,turnoNoturno:false,endsOn:null,rawIds:[],dupIds:[],flags:[]},extra||{});
}
const hm=t=>String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0");
function pairPunches(punches,schedule,cfg,holidays,until){
  const before=cfg.windowBeforeMin,after=cfg.windowAfterMin;
  const[kept,absorbed]=dedupe(punches.map(p=>({...p,ts:truncateToMinute(p.ts)})),cfg);
  const exp=new Map();for(const[d,sh]of schedule)if(sh)exp.set(d,expectedPeriods(d,sh));
  const buckets=new Map(),loose=[];
  for(const p of kept){
    const pIso=isoDate(p.ts);let best=null;
    for(const d of[addDaysIso(pIso,-1),pIso,addDaysIso(pIso,1)]){
      const per=exp.get(d);if(!per)continue;
      const s=per[0][0],e=per[per.length-1][1];
      if(addMinutes(s,-before)<=p.ts&&p.ts<=addMinutes(e,after)){
        const key=[distance(p.ts,s,e),s.getTime()];
        if(best===null||key[0]<best.key[0]||(key[0]===best.key[0]&&key[1]<best.key[1]))best={key,d};
      }
    }
    if(best){if(!buckets.has(best.d))buckets.set(best.d,[]);buckets.get(best.d).push(p)}else loose.push(p);
  }
  // plantão noturno que começa num dia de escala diurna (troca): a entrada da noite fica sozinha no dia escalado e as
  // batidas da madrugada ficam soltas no dia seguinte. Junta essas batidas soltas no dia em que o plantão começou,
  // com as mesmas regras do plantão fora da escala (abaixo): saída antes do meio-dia, até 16 h depois, plantão em até 24 h.
  const virou=new Set();
  for(const d of[...buckets.keys()].sort()){
    const ps=buckets.get(d).sort((a,b)=>a.ts-b.ts);if(ps.length%2===0)continue;
    const ult=ps[ps.length-1];if(ult.ts.getHours()<12)continue;
    const d2=addDaysIso(isoDate(ult.ts),1),nx=loose.filter(p=>isoDate(p.ts)===d2).sort((a,b)=>a.ts-b.ts);if(!nx.length)continue;
    const prim=nx[0],gap=minutesBetween(ult.ts,prim.ts);
    if(prim.ts.getHours()>=12||gap<=0||gap>16*60)continue;
    const leva=[nx.shift()];
    while(nx.length>=2){
      const a=nx[0],b=nx[1],ultimo=leva[leva.length-1];
      if(minutesBetween(ultimo.ts,a.ts)>180||b.ts.getHours()>=12||minutesBetween(ps[0].ts,b.ts)>24*60)break;
      leva.push(nx.shift(),nx.shift());
    }
    leva.forEach(p=>{ps.push(p);loose.splice(loose.indexOf(p),1)});virou.add(d);
  }
  const journeys=[],pend=[];
  const absBy=new Map();for(const a of absorbed){if(!absBy.has(a.dupOf))absBy.set(a.dupOf,[]);absBy.get(a.dupOf).push(a.rawId)}
  for(const d of[...schedule.keys()].sort()){
    const sh=schedule.get(d);if(!sh||(until&&d>until))continue;
    const per=exp.get(d);
    const expectedMin=per.reduce((s,[a,b])=>s+minutesBetween(a,b),0);
    const noturno=shiftCrossesMidnight(sh,d)||isoDate(per[per.length-1][1])!==d;
    const endsOn=noturno?isoDate(per[per.length-1][1]):d;
    const ps=(buckets.get(d)||[]).sort((a,b)=>a.ts-b.ts);
    if(!ps.length){
      // feriado sem batida: dia de feriado (sem previsto), exceto quando o feriado é dia normal da escala (12x36)
      if(holidays.has(d)&&!(cfg.feriadoNormal&&cfg.feriadoNormal.has(d)))journeys.push(newJourney(d,FERIADO,sh.no,{expectedMin:0}));
      else{journeys.push(newJourney(d,FALTA,sh.no,{expectedMin,turnoNoturno:noturno,endsOn,flags:["justificar"]}));pend.push({day:d,kind:"falta",detail:"sem marcações em dia escalado"})}
      continue;
    }
    let pairs,orphan=null,missingLabel=null,strayPunch=null,missingTime=null;
    if(ps.length%2===1&&ps.length===2*per.length-1){
      const fit=fitWithOneMissing(ps,per);
      if(fit){pairs=fit.pairs;missingLabel=fit.missingLabel;missingTime=fit.missingTime;
        const paired=new Set(pairs.flat());strayPunch=ps.find(p=>!paired.has(p))||null;}
    }
    if(!pairs)[pairs,orphan]=sequentialPairs(ps);
    const j=newJourney(d,OK,sh.no,{expectedMin,turnoNoturno:noturno,endsOn,rawIds:ps.map(p=>p.rawId),marcas:ps.map(p=>p.ts)});
    j.dupIds=ps.flatMap(p=>absBy.get(p.rawId)||[]);
    j.intervals=pairs.map(([a,b])=>[a.ts,b.ts]);
    j.workedMin=j.intervals.reduce((s,[a,b])=>s+minutesBetween(a,b),0);
    if(j.intervals.some(([a,b])=>isoDate(a)!==isoDate(b))){
      j.turnoNoturno=true;
      j.endsOn=j.intervals.reduce((mx,[,b])=>(isoDate(b)>mx?isoDate(b):mx),isoDate(j.intervals[0][1]));
    }
    if(!missingLabel&&(ps.length>4||pairs.length>per.length))j.flags.push("multiplos_periodos");
    if(!missingLabel&&cfg.deductPresetBreak&&pairs.length===1&&per.length>=2){
      const[a,b]=j.intervals[0];const[gs,ge]=[per[0][1],per[1][0]];
      if(a<=gs&&b>=ge){j.workedMin-=minutesBetween(gs,ge);j.flags.push("intervalo_preassinalado")}
    }
    if(holidays.has(d)&&j.workedMin>0){j.flags.push("trabalhou_feriado");j.feriadoMin=j.workedMin}
    if(missingLabel){
      j.status=PENDENCIA;j.flags.push("falta_pontual");
      const extra=strayPunch?` (bateu ${hm(strayPunch.ts)})`:"";
      pend.push({day:d,kind:"falta_pontual",detail:`esqueceu de bater ${missingLabel}${extra}`,sugereHora:hm(missingTime)});
    }else if(orphan){
      const nearStart=Math.abs(minutesBetween(orphan.ts,per[0][0]))<=Math.abs(minutesBetween(orphan.ts,per[per.length-1][1]));
      const kind=(pairs.length||nearStart)?"falta_saida":"falta_entrada";
      j.status=PENDENCIA;j.flags.push(kind);
      pend.push({day:d,kind,detail:`marcação ${hm(orphan.ts)} sem par`});
    // plantão trocado para a noite: comparar com o horário diurno daria "12h de atraso" e "12h extra"; vale só o saldo (trabalhado − previsto)
    }else if(pairs.length&&!virou.has(d))applyDeviations(j,per[0][0],per[per.length-1][1],pairs[0][0].ts,pairs[pairs.length-1][1].ts,cfg);
    journeys.push(j);
  }
  const byDay=new Map();for(const p of loose){const d=isoDate(p.ts);if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push(p)}
  byDay.forEach(l=>l.sort((a,b)=>a.ts-b.ts));
  // plantão fora da escala que passa da meia-noite (troca, plantão extra): a entrada da noite fica sem par
  // no dia e a saída da manhã seguinte cai no outro dia. Junta as duas no dia em que o plantão começou.
  for(const d of[...byDay.keys()].sort()){
    const ps=byDay.get(d);if(!ps||ps.length%2===0)continue;
    const ult=ps[ps.length-1],d2=addDaysIso(d,1),nx=byDay.get(d2);
    if(!nx||!nx.length||ult.ts.getHours()<12)continue;
    const prim=nx[0],gap=minutesBetween(ult.ts,prim.ts);
    if(prim.ts.getHours()>=12||gap<=0||gap>16*60)continue;
    ps.push(nx.shift());
    // intervalo depois da meia-noite (ex.: 13:00–01:00, 02:00–05:35): o par seguinte da madrugada é o mesmo plantão
    // se começa até 3 h depois da última batida, termina antes do meio-dia e o plantão inteiro cabe em 24 h
    while(nx.length>=2){
      const a=nx[0],b=nx[1],ultimo=ps[ps.length-1];
      if(minutesBetween(ultimo.ts,a.ts)>180||b.ts.getHours()>=12||minutesBetween(ps[0].ts,b.ts)>24*60)break;
      ps.push(nx.shift(),nx.shift());
    }
    if(!nx.length)byDay.delete(d2);
  }
  for(const d of[...byDay.keys()].sort()){
    if(until&&d>until)continue;
    const ps=byDay.get(d);const[pairs,orphan]=sequentialPairs(ps);
    const ivs=pairs.map(([a,b])=>[a.ts,b.ts]);const w=ivs.reduce((s,[a,b])=>s+minutesBetween(a,b),0);
    const j=newJourney(d,SEM_ESCALA,null,{intervals:ivs,workedMin:w,extraMin:w,rawIds:ps.map(p=>p.rawId),marcas:ps.map(p=>p.ts),endsOn:ps.length?isoDate(ps[ps.length-1].ts):d});
    journeys.push(j);pend.push({day:d,kind:"marcacao_sem_escala",detail:`${ps.length} marcação(ões) sem escala`});
    if(orphan){j.flags.push("falta_saida");pend.push({day:d,kind:"falta_saida",detail:`marcação ${hm(orphan.ts)} sem par`})}
  }
  journeys.sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:0);
  return{journeys,pendencies:pend,absorbed};
}

