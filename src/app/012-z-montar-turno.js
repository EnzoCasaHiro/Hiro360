/* ================= MONTAR TURNO (assistente para 5x2, 6x1 e 12x36) =================
   Escolhe o tipo, a hora de entrada, o intervalo e as folgas; as horas por dia e por semana aparecem enquanto se digita,
   com o limite semanal (escalaLimiteMin: 42h desde 16/12/2026) e os avisos da CLT (intervalo do art. 71, jornada acima de 10h).
   Em "Turnos da casa" cria o turno; na linha do integrante cria (ou reaproveita) o turno e já aplica a escala nele. */
/* >>> conta */
// tipos: dias fixos (trab dias por semana; "pers" escolhe as folgas) ou ciclo [trabalha, folga] com plantão de h horas.
// Regras (42h e 2 folgas desde 16/12/2026) só avisam ("regras"); só não monta o que é impossível ("erros").
const MT_TIPOS={"5x2":{trab:5,folgas:[5,6],rot:"5x2"},"6x1":{trab:6,folgas:[6],rot:"6x1"},"4x3":{trab:4,folgas:[4,5,6],rot:"4x3"},"pers":{folgas:[5,6],rot:"Personalizado"},"12x36":{ciclo:[1,1],h:12,rot:"12x36"},"24x72":{ciclo:[1,3],h:24,rot:"24x72"},"dia":{dia:true,rot:"Dia a dia"}};
const MT_WD=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
const mtMin=hm=>{const m=/^(\d{1,2}):(\d{2})$/.exec(hm||"");return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null};
const mtHM=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const mtH=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h+"h"+(r?String(r).padStart(2,"0"):"")};
// minutos entre 22h e 5h (adicional noturno) nos períodos [[início,fim]] contados a partir da meia-noite do dia da entrada
const mtNoturno=ps=>ps.reduce((s,[a,b])=>s+[[-120,300],[1320,1740],[2760,3180]].reduce((t,[x,y])=>t+Math.max(0,Math.min(b,y)-Math.max(a,x)),0),0);
// períodos de um dia: entrada e, trabalho w minutos, intervalo iv começando em p (só se couber e o dia tiver mais de 6h, ou se pedido)
function mtPeriodos(e,w,iv,p){return iv&&p>e&&p<e+w?[[e,p],[p+iv,e+w+iv]]:[[e,e+w]]}
const mtTexto=ps=>ps.map(([a,b])=>mtHM(a)+"-"+mtHM(b)).join(", ");
// o: {tipo, metaMin, entrada, intervalo (min), intIni ("" = 4h depois da entrada), folgas [0=seg…6=dom], curto {dia, min} (um dia mais curto), iso}
function mtCalc(o){
  const erros=[],avisos=[],T=MT_TIPOS[o.tipo];if(!T)return{ok:false,erros:["Escolha o tipo de escala."],avisos};
  if(T.dia)return mtCalcDia(o);
  const e=mtMin(o.entrada),iv=Math.max(0,Math.round(+o.intervalo||0));
  if(e==null)erros.push("Informe a hora de entrada (ex.: 08:00).");
  if(iv>240)erros.push("Intervalo muito longo: até 4h.");
  let dias=[0,1,2,3,4,5,6],minDia=0,diasSemana,curto=null;
  if(T.ciclo){minDia=T.h*60-iv;diasSemana=7*T.ciclo[0]/(T.ciclo[0]+T.ciclo[1])}
  else{
    const folgas=[...new Set((o.folgas||[]).map(Number))].filter(w=>w>=0&&w<=6);
    if(T.trab&&folgas.length!==7-T.trab)erros.push(`Na ${T.rot} são ${7-T.trab} dia(s) de folga por semana: marque ${7-T.trab}.`);
    if(folgas.length>6)erros.push("Deixe pelo menos 1 dia de trabalho.");
    dias=dias.filter(w=>!folgas.includes(w));diasSemana=dias.length;
    const meta=Math.round(+o.metaMin||0);if(!(meta>0)||meta>60*60)erros.push("Informe as horas semanais.");
    if(o.curto&&o.curto.min>0){
      curto={dia:+o.curto.dia,min:Math.round(+o.curto.min)};
      if(!dias.includes(curto.dia))erros.push("O dia mais curto precisa ser um dia de trabalho.");
      else if(dias.length<2)erros.push("Para ter um dia mais curto, são precisos 2 dias de trabalho ou mais.");
      else minDia=Math.round((meta-curto.min)/(dias.length-1));
      if(!erros.length&&curto.min>=minDia)erros.push("O dia mais curto precisa ter menos horas que os outros dias.");
    }else minDia=dias.length?Math.round(meta/dias.length):0;
  }
  if(erros.length)return{ok:false,erros,avisos};
  let p=e+240;if(o.intIni){const x=mtMin(o.intIni);if(x==null)return{ok:false,erros:["Confira a hora em que começa o intervalo."],avisos};p=x<e?x+1440:x}
  if(iv&&!(p>e&&p<e+minDia))return{ok:false,erros:["O intervalo precisa começar depois da entrada e antes da saída."],avisos};
  const ps=mtPeriodos(e,minDia,iv,p),texto=mtTexto(ps),diasTexto={};
  if(curto){const pc=mtPeriodos(e,curto.min,curto.min>360?iv:0,p);diasTexto[curto.dia]=mtTexto(pc)}
  const minSemana=Math.round(minDia*diasSemana)+(curto?curto.min-minDia:0),limite=escalaLimiteMin(o.iso),acima=minSemana>limite;
  if(minDia>360&&iv<60)avisos.push("Mais de 6h por dia: o intervalo mínimo é de 1h (CLT, art. 71)."+(T.ciclo?" No plantão sem intervalo, ele precisa estar no acordo e ser pago.":""));
  else if(minDia>240&&minDia<=360&&iv<15)avisos.push("Entre 4h e 6h por dia: o intervalo mínimo é de 15 min (CLT, art. 71).");
  if(iv>120)avisos.push("Intervalo acima de 2h só com acordo escrito (CLT, art. 71).");
  if(!T.ciclo&&minDia>600)avisos.push("Mais de 10h por dia: passa do limite da CLT (8h + 2h extras).");
  if(o.tipo==="24x72")avisos.push("Plantão de 24h só com previsão em convenção ou acordo coletivo.");
  const noturnoDia=mtNoturno(ps),regras=mtRegras(minSemana,limite,diasSemana);
  return{ok:true,erros:[],regras,fora:regras.length>0,avisos,
    acima,limite,texto,diasTexto,dias,minDia,minSemana,diasSemana,noturnoDia,ciclo:T.ciclo||null,saida:mtHM(ps[ps.length-1][1]),intIni:iv?mtHM(p):""};
}
// "Dia a dia": o.diaDia={0..6: {on, ent, sai, ivIni, ivFim}}; cada dia com o seu horário. O turno guarda o horário mais comum
// e os outros dias como exceção (turno.dias), igual a "Personalizar por dia da semana".
function mtCalcDia(o){
  const erros=[],avisos=[],D=o.diaDia||{},porDia={},txt={};let noturnoSemana=0;
  for(let w=0;w<7;w++){
    const x=D[w];if(!x||!x.on)continue;const n=MT_WD[w],e=mtMin(x.ent),sx=mtMin(x.sai);
    if(e==null||sx==null){erros.push(`${n}: informe a entrada e a saída.`);continue}
    const fim=sx<=e?sx+1440:sx;let ps=[[e,fim]],iv=0;
    if(x.ivIni||x.ivFim){
      let a=mtMin(x.ivIni),b=mtMin(x.ivFim);if(a==null||b==null){erros.push(`${n}: informe o começo e o fim do intervalo (ou deixe os dois vazios).`);continue}
      if(a<e)a+=1440;if(b<a)b+=1440;
      if(!(a>e&&b>a&&b<fim)){erros.push(`${n}: o intervalo precisa ficar entre a entrada e a saída.`);continue}
      ps=[[e,a],[b,fim]];iv=b-a;
    }
    const m=ps.reduce((t,[a,b])=>t+b-a,0);
    porDia[w]=m;txt[w]=mtTexto(ps);noturnoSemana+=mtNoturno(ps);
    if(m>360&&iv<60)avisos.push(`${n}: mais de 6h no dia, o intervalo mínimo é de 1h (CLT, art. 71).`);
    else if(m>240&&m<=360&&iv<15)avisos.push(`${n}: entre 4h e 6h no dia, o intervalo mínimo é de 15 min (CLT, art. 71).`);
    if(iv>120)avisos.push(`${n}: intervalo acima de 2h só com acordo escrito (CLT, art. 71).`);
    if(m>600)avisos.push(`${n}: mais de 10h no dia, passa do limite da CLT (8h + 2h extras).`);
  }
  const dias=Object.keys(porDia).map(Number).sort();
  if(!dias.length&&!erros.length)erros.push("Marque pelo menos um dia de trabalho.");
  if(erros.length)return{ok:false,erros,avisos};
  const cont={};dias.forEach(w=>cont[txt[w]]=(cont[txt[w]]||0)+1);
  const texto=Object.keys(cont).sort((a,b)=>cont[b]-cont[a])[0],diasTexto={};dias.forEach(w=>{if(txt[w]!==texto)diasTexto[w]=txt[w]});
  const minSemana=dias.reduce((t,w)=>t+porDia[w],0),limite=escalaLimiteMin(o.iso),acima=minSemana>limite,regras=mtRegras(minSemana,limite,dias.length);
  return{ok:true,erros:[],regras,fora:regras.length>0,avisos,
    acima,limite,texto,diasTexto,dias,porDia,minDia:Math.round(minSemana/dias.length),minSemana,diasSemana:dias.length,noturnoSemana,noturnoDia:0,ciclo:null,saida:"",intIni:""};
}
// o que está fora da regra (só aviso): horas acima do limite e, desde 16/12/2026, mais de 5 dias de trabalho por semana
function mtRegras(minSemana,limite,diasSemana){
  const R=[];if(minSemana>limite)R.push(`São ${mtH(minSemana)} por semana e o máximo é ${mtH(limite)}${limite<44*60?" desde 16/12/2026":""}.`);
  if(limite<44*60&&diasSemana>5+1e-9)R.push(`São ${String(Math.round(diasSemana*10)/10).replace(".",",")} dias de trabalho por semana: desde 16/12/2026 são no mínimo 2 folgas (a 6x1 não é mais permitida).`);
  return R;
}
/* <<< conta */
// abre o assistente; igId: aplica a escala nesse integrante (senão só cria o turno em "Turnos da casa")
function mtAbrir(igId){
  const ig=igId?S.integrantes[igId]:null;if(igId&&!ig)return toast("Integrante não encontrado.",true);
  const lim=escalaLimiteMin(hojeIso()),WDN=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
  const DESC={"5x2":"5 dias de trabalho, 2 de folga","4x3":"4 dias de trabalho, 3 de folga","6x1":"6 dias de trabalho, 1 de folga (fora da regra desde 16/12/2026)","pers":"você escolhe as folgas e os dias de trabalho","12x36":"plantão de 12h, dia sim, dia não","24x72":"plantão de 24h, 3 dias de folga","dia":"cada dia com o seu horário: entrada, saída e intervalo"};
  const ov=openModal(`<h3>Montar ${ig?"escala — "+esc(nomeInteg(ig)):"turno"}</h3><p class="sub">Escolha o tipo e preencha a entrada, o intervalo e as folgas. A conta aparece embaixo enquanto você digita. O sistema avisa o que estiver fora das regras, mas deixa aplicar.</p>
   <label>Tipo de escala</label><div class="row" style="flex-wrap:wrap;gap:6px">${Object.entries(MT_TIPOS).map(([t,x])=>`<button type="button" class="b sec" data-mt="${t}" title="${DESC[t]}" style="flex:none">${x.rot}</button>`).join("")}</div><p class="sub" id="mtdesc" style="margin:4px 0 0"></p>
   <div id="mtmw"><label>Horas por semana</label><div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><input type="number" min="1" max="60" step="0.5" id="mtmeta" value="${lim/60}" style="max-width:110px">${[42,40,36,30,20].filter(h=>h*60<=lim).map(h=>`<button type="button" class="b sec sm" data-mth="${h}" style="flex:none">${h}h</button>`).join("")}</div></div>
   <div class="row" id="mtbw"><div><label>Entrada</label><input type="time" id="mtent" value="08:00"></div>
    <div><label>Intervalo</label><select id="mtint">${[[0,"sem intervalo"],[15,"15 min"],[30,"30 min"],[60,"1h"],[90,"1h30"],[120,"2h"],[180,"3h"]].map(([v,l])=>`<option value="${v}" ${v===60?"selected":""}>${l}</option>`).join("")}</select></div>
    <div><label>Intervalo começa às</label><input type="time" id="mtini" value=""><div class="sub">Vazio: 4h depois da entrada.</div></div></div>
   <div id="mtfw"><label>Dias de folga</label><div class="daypicker">${WDN.map((d,k)=>`<button type="button" class="daypill" data-fol="${k}">${d}</button>`).join("")}</div>
    <label style="display:flex;gap:6px;align-items:center;font-weight:400;margin-top:8px"><input type="checkbox" id="mtcok"> Um dia com menos horas (ex.: sábado só de manhã)</label>
    <div class="row" id="mtcw" style="display:none"><div><label>Dia</label><select id="mtcdia">${WDN.map((d,k)=>`<option value="${k}">${d}</option>`).join("")}</select></div><div><label>Horas nesse dia</label><input type="number" min="0.5" max="12" step="0.5" id="mtcmin" value="4"></div></div></div>
   <div id="mtdw" style="display:none"><div class="wrap"><table style="font-size:12.5px"><thead><tr><th>Dia</th><th title="Trabalha nesse dia">Trab.</th><th>Entrada</th><th>Intervalo</th><th>até</th><th>Saída</th><th>Horas</th></tr></thead><tbody>
    ${WDN.map((d,k)=>`<tr><td><b>${d}</b></td><td><input type="checkbox" data-ddon="${k}"></td>${["ent","ivIni","ivFim","sai"].map(c=>`<td style="padding:3px 2px"><input type="time" data-dd="${k}|${c}" style="width:86px;min-width:0;padding:5px 4px;font-size:12.5px"></td>`).join("")}<td id="mtdh${k}" style="white-space:nowrap;font-weight:700">—</td></tr>`).join("")}</tbody></table></div>
    <p class="sub">Deixe o intervalo vazio se não houver. Saída antes da entrada = passa da meia-noite.</p></div>
   ${ig?`<div id="mtpw" style="display:none"><label>Uma data em que a pessoa trabalhou (plantão)</label><input type="date" id="mtpini" value="${esc(ig.cicloInicio||"")}"></div>`:""}
   <label>Nome do turno</label><input id="mtnome" maxlength="60">
   <div class="callout" id="mtres" style="margin-top:10px"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="b sec" id="mtcx">Cancelar</button><button class="b" id="mtok">${ig?"Aplicar a "+esc(nomeInteg(ig).split(" ")[0]):"Criar turno"}</button></div>`);
  const g=s=>ov.querySelector(s);let tipo="5x2",folgas=[5,6],nomeAuto=true;
  const ler=()=>({tipo,metaMin:Math.round(+g("#mtmeta").value*60),entrada:g("#mtent").value,intervalo:+g("#mtint").value||0,intIni:g("#mtini").value,folgas,diaDia:ddLer(),
    curto:g("#mtcok").checked&&!MT_TIPOS[tipo].ciclo?{dia:+g("#mtcdia").value,min:Math.round(+g("#mtcmin").value*60)}:null,iso:hojeIso()});
  // tabela do dia a dia: lê e preenche (a partir da escala montada nos outros tipos)
  const ddLer=()=>{const D={};for(let k=0;k<7;k++){const v=c=>ov.querySelector(`[data-dd="${k}|${c}"]`).value;D[k]={on:ov.querySelector(`[data-ddon="${k}"]`).checked,ent:v("ent"),sai:v("sai"),ivIni:v("ivIni"),ivFim:v("ivFim")}}return D};
  const ddPreenche=r=>{if(!r||!r.texto||r.ciclo)return;for(let k=0;k<7;k++){const t=r.dias.includes(k)?(r.diasTexto[k]||r.texto):"",p=t?t.split(", ").map(x=>x.split("-")):[],set=(c,v)=>ov.querySelector(`[data-dd="${k}|${c}"]`).value=v||"";
    ov.querySelector(`[data-ddon="${k}"]`).checked=!!t;set("ent",p[0]&&p[0][0]);set("sai",p.length?p[p.length-1][1]:"");set("ivIni",p.length>1?p[0][1]:"");set("ivFim",p.length>1?p[1][0]:"")}};
  const pinta=()=>{
    const T=MT_TIPOS[tipo];
    ov.querySelectorAll("[data-mt]").forEach(b=>b.className="b"+(b.dataset.mt===tipo?"":" sec"));
    ov.querySelectorAll("[data-fol]").forEach(b=>b.classList.toggle("on",folgas.includes(+b.dataset.fol)));
    g("#mtdesc").textContent=DESC[tipo];g("#mtmw").style.display=g("#mtfw").style.display=T.ciclo||T.dia?"none":"";g("#mtbw").style.display=T.dia?"none":"";g("#mtdw").style.display=T.dia?"":"none";g("#mtcw").style.display=g("#mtcok").checked?"":"none";
    const pw=g("#mtpw");if(pw)pw.style.display=T.ciclo?"":"none";
    const r=mtCalc(ler());
    for(let k=0;k<7;k++)ov.querySelectorAll(`[data-dd^="${k}|"]`).forEach(i=>i.style.opacity=ov.querySelector(`[data-ddon="${k}"]`).checked?"1":".45");
    for(let k=0;k<7;k++)g("#mtdh"+k).textContent=r.porDia&&r.porDia[k]!=null?mtH(r.porDia[k]):"—";
    if(nomeAuto)g("#mtnome").value=r.texto?`${T.rot}${T.ciclo?"":" "+String(Math.round(r.minSemana/6)/10).replace(".",",")+"h"} · ${r.texto.slice(0,5)}${T.dia?"":Object.keys(r.diasTexto||{}).length?" · "+WDN[Object.keys(r.diasTexto)[0]]+" curto":""}`:"";
    const box=g("#mtres");box.className="callout "+(r.ok&&!r.fora?"":"sand");const ivm=+g("#mtint").value||0;
    box.innerHTML=!r.texto?`<b>${esc(r.erros.join(" "))}</b>`:T.dia?
      `<div><b>Horário:</b> ${r.dias.map(w=>`${WDN[w]} ${esc(r.diasTexto[w]||r.texto)}`).join(" · ")}</div>
       <div><b>Dias trabalhados:</b> ${esc(r.dias.map(w=>WDN[w]).join(", "))} (${r.diasSemana} por semana)</div>
       <div><b>Horas por semana:</b> ${esc(mtH(r.minSemana))} · limite ${esc(mtH(r.limite))} · <b style="color:${r.acima?"var(--bad,#B3261E)":"var(--ok,#2E7D32)"}">${r.acima?"ACIMA DO LIMITE":"dentro do limite"}</b></div>
       ${r.noturnoSemana?`<div><b>Trabalho noturno:</b> ${esc(mtH(r.noturnoSemana))} por semana entre 22h e 5h (tem adicional noturno)</div>`:""}
       ${r.regras&&r.regras.length?`<div style="color:var(--bad,#B3261E);margin-top:6px"><b>FORA DA REGRA:</b> ${esc(r.regras.join(" "))} Dá para aplicar assim mesmo.</div>`:""}${r.avisos.map(a=>`<div style="margin-top:6px">⚠ ${esc(a)}</div>`).join("")}`:
      `<div><b>Horário:</b> ${!Object.keys(r.diasTexto).length||T.ciclo?`${esc(r.texto)} · sai às ${esc(r.saida)}`:[[r.dias.filter(w=>!r.diasTexto[w]),r.texto,r.minDia],...Object.entries(r.diasTexto).map(([w,t])=>[[+w],t,Math.round(+g("#mtcmin").value*60)])].map(([ws,t,m])=>`${esc(ws.map(w=>WDN[w]).join(", "))}: <b>${esc(t)}</b> (${esc(mtH(m))})`).join(" · ")}</div>
       <div><b>Dias trabalhados:</b> ${T.ciclo?`${esc(T.rot)}: em média ${String(r.diasSemana).replace(".",",")} por semana`:esc(r.dias.map(w=>WDN[w]).join(", "))+" ("+r.diasSemana+" por semana)"}</div>
       <div><b>Horas por dia:</b> ${esc(mtH(r.minDia))} trabalhadas${ivm&&r.intIni?" + "+esc(mtH(ivm))+" de intervalo":""}${Object.keys(r.diasTexto).length?" (no dia curto, "+esc(mtH(+g("#mtcmin").value*60))+")":""}</div>
       <div><b>Horas por semana:</b> ${esc(mtH(r.minSemana))}${T.ciclo?" em média":""} · limite ${esc(mtH(r.limite))} · <b style="color:${r.acima?"var(--bad,#B3261E)":"var(--ok,#2E7D32)"}">${r.acima?"ACIMA DO LIMITE":"dentro do limite"}</b></div>
       ${r.noturnoDia?`<div><b>Trabalho noturno:</b> ${esc(mtH(r.noturnoDia))} por dia entre 22h e 5h (tem adicional noturno)</div>`:""}
       ${r.regras&&r.regras.length?`<div style="color:var(--bad,#B3261E);margin-top:6px"><b>FORA DA REGRA:</b> ${esc(r.regras.join(" "))} Dá para aplicar assim mesmo.</div>`:""}${r.avisos.map(a=>`<div style="margin-top:6px">⚠ ${esc(a)}</div>`).join("")}`;
    g("#mtok").disabled=!r.ok;
  };
  ov.querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>{const antes=tipo==="dia"?null:mtCalc(ler());tipo=b.dataset.mt;if(tipo==="dia")ddPreenche(antes);folgas=(MT_TIPOS[tipo].folgas||[]).slice();nomeAuto=true;pinta()});
  ov.querySelectorAll("[data-mth]").forEach(b=>b.onclick=()=>{g("#mtmeta").value=b.dataset.mth;pinta()});
  ov.querySelectorAll("[data-fol]").forEach(b=>b.onclick=()=>{const k=+b.dataset.fol;if(MT_TIPOS[tipo].trab&&!folgas.includes(k)&&folgas.length>=7-MT_TIPOS[tipo].trab)folgas=folgas.slice(1);folgas=folgas.includes(k)?folgas.filter(x=>x!==k):[...folgas,k];pinta()});
  // dia mais curto: começa no último dia de trabalho da semana (ex.: sexta na 5x2), não na segunda
  g("#mtcok").addEventListener("change",()=>{if(g("#mtcok").checked){const r=mtCalc({...ler(),curto:null});if(r.dias&&r.dias.length)g("#mtcdia").value=String(r.dias[r.dias.length-1])}});
  ov.querySelectorAll("input,select").forEach(i=>i.addEventListener(i.tagName==="SELECT"||i.type==="checkbox"?"change":"input",()=>{if(i.id==="mtnome")nomeAuto=false;else pinta()}));
  g("#mtcx").onclick=()=>ov.remove();
  g("#mtok").onclick=()=>{
    const r=mtCalc(ler());if(!r.ok)return toast(r.erros.join(" ")||"Confira os campos.",true);
    const mesmo=x=>x.texto===r.texto&&JSON.stringify(x.dias||{})===JSON.stringify(r.diasTexto);
    let lista=turnosList().map(t=>({...t,dias:{...(t.dias||{})}})),t=lista.find(mesmo);
    if(!t){t={no:Math.max(0,...lista.map(x=>+x.no||0))+1,nome:g("#mtnome").value.trim().slice(0,60),texto:r.texto,dias:{...r.diasTexto}};lista.push(t)}
    if(ig){
      const o={...strip(ig),turno:String(t.no)};
      if(r.ciclo){const ci=g("#mtpini").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(ci))return toast("Informe uma data em que a pessoa trabalhou no plantão.",true);Object.assign(o,{escalaModo:"ciclo",cicloTrab:r.ciclo[0],cicloFolga:r.ciclo[1],cicloInicio:ci})}
      else Object.assign(o,{escalaModo:"semana",dias:r.dias.slice()});
      const er=escalaAcimaLimite(o,hojeIso(),lista);if(er)setTimeout(()=>toast("Aplicada, mas fora da regra: "+er,true),80);
      if(lista.length!==turnosList().length)saveCfg({turnos:lista});
      put("integrantes",ig.id,o);toast(`Escala de ${nomeInteg(ig)} aplicada: turno ${t.no} (${r.texto}).`);
    }else if(lista.length===turnosList().length)return toast(`Esse horário já existe: turno ${t.no}.`,true);
    else{saveCfg({turnos:lista});toast(`Turno ${t.no} criado.`)}
    TURN_DRAFT=null;BHCACHE.clear();if(POINT.result)calcular(false);ov.remove();setTimeout(()=>go("turnos",true),50);
  };
  pinta();
}
