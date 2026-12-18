/* ================= MONTAR TURNO (assistente para 5x2, 6x1 e 12x36) =================
   Escolhe o tipo, a hora de entrada, o intervalo e as folgas; as horas por dia e por semana aparecem enquanto se digita,
   com o limite semanal (escalaLimiteMin: 42h desde 16/12/2026) e os avisos da CLT (intervalo do art. 71, jornada acima de 10h).
   Em "Turnos da casa" cria o turno; na linha do integrante cria (ou reaproveita) o turno e já aplica a escala nele. */
/* >>> conta */
const MT_TIPOS={"5x2":{trab:5,folgas:[5,6]},"6x1":{trab:6,folgas:[6]},"12x36":{}};
const mtMin=hm=>{const m=/^(\d{1,2}):(\d{2})$/.exec(hm||"");return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null};
const mtHM=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const mtH=m=>{const h=Math.floor(m/60),r=m%60;return h+"h"+(r?String(r).padStart(2,"0"):"")};
// o: {tipo, metaMin (5x2/6x1), entrada "08:00", intervalo (min), intIni "12:00" ou "" (4h depois da entrada), folgas [0=seg…6=dom], iso (data do limite)}
function mtCalc(o){
  const erros=[],avisos=[],T=MT_TIPOS[o.tipo];if(!T)return{ok:false,erros:["Escolha o tipo de escala."],avisos};
  const e=mtMin(o.entrada),iv=Math.max(0,Math.round(+o.intervalo||0)),d1236=o.tipo==="12x36";
  if(e==null)erros.push("Informe a hora de entrada (ex.: 08:00).");
  if(iv>240)erros.push("Intervalo muito longo: até 4h.");
  let dias=[0,1,2,3,4,5,6],minDia=0;
  if(d1236)minDia=720-iv; // plantão de 12h, com o intervalo dentro dele
  else{
    const folgas=[...new Set((o.folgas||[]).map(Number))].filter(w=>w>=0&&w<=6),nf=7-T.trab;
    if(folgas.length!==nf)erros.push(`Na ${o.tipo} são ${nf} dia(s) de folga por semana: marque ${nf}.`);
    dias=dias.filter(w=>!folgas.includes(w));
    const meta=Math.round(+o.metaMin||0);if(!(meta>0)||meta>60*60)erros.push("Informe as horas semanais.");
    minDia=dias.length?Math.round(meta/dias.length):0;
  }
  if(erros.length)return{ok:false,erros,avisos};
  const span=d1236?720:minDia+iv;
  let p=e+240;if(o.intIni){const x=mtMin(o.intIni);if(x==null)return{ok:false,erros:["Confira a hora em que começa o intervalo."],avisos};p=x<e?x+1440:x}
  if(iv&&!(p>e&&p+iv<e+span))return{ok:false,erros:["O intervalo precisa começar depois da entrada e terminar antes da saída."],avisos};
  const texto=iv?`${mtHM(e)}-${mtHM(p)}, ${mtHM(p+iv)}-${mtHM(e+span)}`:`${mtHM(e)}-${mtHM(e+span)}`;
  const diasSemana=d1236?3.5:dias.length,minSemana=Math.round(minDia*diasSemana),limite=escalaLimiteMin(o.iso),acima=minSemana>limite;
  if(minDia>360&&iv<60)avisos.push("Mais de 6h por dia: o intervalo mínimo é de 1h (CLT, art. 71)."+(d1236?" Na 12x36 sem intervalo, ele precisa estar no acordo e ser pago.":""));
  else if(minDia>240&&minDia<=360&&iv<15)avisos.push("Entre 4h e 6h por dia: o intervalo mínimo é de 15 min (CLT, art. 71).");
  if(iv>120)avisos.push("Intervalo acima de 2h só com acordo escrito (CLT, art. 71).");
  if(!d1236&&minDia>600)avisos.push("Mais de 10h por dia: passa do limite da CLT (8h + 2h extras).");
  return{ok:!acima,erros:acima?[`São ${mtH(minSemana)} por semana e o máximo é ${mtH(limite)}${limite<44*60?" desde 16/12/2026":""}. Diminua as horas.`]:[],avisos,
    acima,limite,texto,dias,minDia,minSemana,diasSemana,saida:mtHM(e+span),intIni:iv?mtHM(p):""};
}
/* <<< conta */
// abre o assistente; igId: aplica a escala nesse integrante (senão só cria o turno em "Turnos da casa")
function mtAbrir(igId){
  const ig=igId?S.integrantes[igId]:null;if(igId&&!ig)return toast("Integrante não encontrado.",true);
  const lim=escalaLimiteMin(hojeIso()),WDN=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
  const ov=openModal(`<h3>Montar ${ig?"escala — "+esc(nomeInteg(ig)):"turno"}</h3><p class="sub">Escolha o tipo e preencha a entrada, o intervalo e as folgas. A conta aparece embaixo enquanto você digita.</p>
   <label>Tipo de escala</label><div class="row" id="mttipo">${Object.keys(MT_TIPOS).map(t=>`<button type="button" class="b sec" data-mt="${t}" style="flex:none">${t}</button>`).join("")}</div>
   <div class="row"><div id="mtmw"><label>Horas por semana</label><input type="number" min="1" max="60" step="0.5" id="mtmeta" value="${lim/60}"></div>
    <div><label>Entrada</label><input type="time" id="mtent" value="08:00"></div>
    <div><label>Intervalo (minutos)</label><input type="number" min="0" max="240" step="5" id="mtint" value="60"></div>
    <div><label>Intervalo começa às</label><input type="time" id="mtini" value=""><div class="sub">Vazio: 4h depois da entrada.</div></div></div>
   <div id="mtfw"><label>Dias de folga</label><div class="daypicker" id="mtfol">${WDN.map((d,k)=>`<button type="button" class="daypill" data-fol="${k}">${d}</button>`).join("")}</div></div>
   ${ig?`<div id="mtcw" style="display:none"><label>Uma data em que a pessoa trabalhou (plantão)</label><input type="date" id="mtcini" value="${esc(ig.cicloInicio||"")}"></div>`:""}
   <div class="row"><div style="flex:2"><label>Nome do turno</label><input id="mtnome" maxlength="60"></div></div>
   <div class="callout" id="mtres" style="margin-top:10px"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="b sec" id="mtcx">Cancelar</button><button class="b" id="mtok">${ig?"Aplicar a "+esc(nomeInteg(ig).split(" ")[0]):"Criar turno"}</button></div>`);
  const g=s=>ov.querySelector(s);let tipo="5x2",folgas=[5,6],nomeAuto=true;
  const ler=()=>({tipo,metaMin:Math.round(+g("#mtmeta").value*60),entrada:g("#mtent").value,intervalo:+g("#mtint").value||0,intIni:g("#mtini").value,folgas,iso:hojeIso()});
  const pinta=()=>{
    ov.querySelectorAll("[data-mt]").forEach(b=>b.className="b"+(b.dataset.mt===tipo?"":" sec"));
    ov.querySelectorAll("[data-fol]").forEach(b=>b.classList.toggle("on",folgas.includes(+b.dataset.fol)));
    g("#mtmw").style.display=g("#mtfw").style.display=tipo==="12x36"?"none":"";const cw=g("#mtcw");if(cw)cw.style.display=tipo==="12x36"?"":"none";
    const r=mtCalc(ler());
    if(nomeAuto)g("#mtnome").value=r.texto?`${tipo}${tipo==="12x36"?"":" "+String(Math.round(r.minSemana/6)/10).replace(".",",")+"h"} · ${r.texto.slice(0,5)}`:"";
    const box=g("#mtres");box.className="callout "+(r.ok?"":"sand");
    box.innerHTML=!r.texto?`<b>${esc(r.erros.join(" "))}</b>`:
      `<div><b>Horário:</b> ${esc(r.texto)} · sai às ${esc(r.saida)}</div>
       <div><b>Dias trabalhados:</b> ${tipo==="12x36"?"dia sim, dia não (3,5 por semana em média)":esc(r.dias.map(w=>WDN[w]).join(", "))+" ("+r.diasSemana+" por semana)"}</div>
       <div><b>Horas por dia:</b> ${esc(mtH(r.minDia))} trabalhadas${+g("#mtint").value?" + "+esc(mtH(+g("#mtint").value||0))+" de intervalo":""}</div>
       <div><b>Horas por semana:</b> ${esc(mtH(r.minSemana))}${tipo==="12x36"?" em média":""} · limite ${esc(mtH(r.limite))} · <b style="color:${r.acima?"var(--bad,#B3261E)":"var(--ok,#2E7D32)"}">${r.acima?"ACIMA DO LIMITE":"dentro do limite"}</b></div>
       ${r.erros.length?`<div style="color:var(--bad,#B3261E);margin-top:6px">${esc(r.erros.join(" "))}</div>`:""}${r.avisos.map(a=>`<div style="margin-top:6px">⚠ ${esc(a)}</div>`).join("")}`;
    g("#mtok").disabled=!r.ok;
  };
  ov.querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>{tipo=b.dataset.mt;folgas=(MT_TIPOS[tipo].folgas||[]).slice();pinta()});
  ov.querySelectorAll("[data-fol]").forEach(b=>b.onclick=()=>{const k=+b.dataset.fol;folgas=folgas.includes(k)?folgas.filter(x=>x!==k):[...folgas,k];pinta()});
  ov.querySelectorAll("input").forEach(i=>i.addEventListener("input",()=>{if(i.id==="mtnome")nomeAuto=false;else pinta()}));
  g("#mtcx").onclick=()=>ov.remove();
  g("#mtok").onclick=()=>{
    const r=mtCalc(ler());if(!r.ok)return toast(r.erros.join(" ")||"Confira os campos.",true);
    let lista=turnosList().map(t=>({...t,dias:{...(t.dias||{})}})),t=lista.find(x=>x.texto===r.texto&&!Object.keys(x.dias||{}).length);
    if(!t){t={no:Math.max(0,...lista.map(x=>+x.no||0))+1,nome:g("#mtnome").value.trim().slice(0,60),texto:r.texto,dias:{}};lista.push(t)}
    if(ig){
      const o={...strip(ig),turno:String(t.no)};
      if(tipo==="12x36"){const ci=g("#mtcini").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(ci))return toast("Informe uma data em que a pessoa trabalhou no plantão.",true);Object.assign(o,{escalaModo:"ciclo",cicloTrab:1,cicloFolga:1,cicloInicio:ci})}
      else Object.assign(o,{escalaModo:"semana",dias:r.dias.slice()});
      const er=escalaAcimaLimite(o,hojeIso(),lista);if(er)return toast(er,true);
      if(lista.length!==turnosList().length)saveCfg({turnos:lista});
      put("integrantes",ig.id,o);toast(`Escala de ${nomeInteg(ig)} aplicada: turno ${t.no} (${r.texto}).`);
    }else if(lista.length===turnosList().length)return toast(`Esse horário já existe: turno ${t.no}.`,true);
    else{saveCfg({turnos:lista});toast(`Turno ${t.no} criado.`)}
    TURN_DRAFT=null;BHCACHE.clear();if(POINT.result)calcular(false);ov.remove();setTimeout(()=>go("turnos",true),50);
  };
  pinta();
}
