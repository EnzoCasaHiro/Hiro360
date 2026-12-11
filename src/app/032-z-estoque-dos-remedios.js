/* ---------- estoque dos remédios da prescrição (cada residente tem o seu) ----------
   Campos do remédio (r.meds): estoque (saldo), estUn ("un" ou "mL"), porDose e doseUn ("un", "gotas" ou "mL"), gotasMl (padrão 20).
   Cada "Administrado" tira uma dose do saldo; "Desfazer" devolve (032, marRegistra). No servidor: lib/estoque-med.js (mesma conta). */
const MED_UN={un:"unidade(s)",mL:"mL",gotas:"gota(s)"};
function medConsumo(m){
  const pd=+m.porDose,q=m.porDose!==""&&m.porDose!=null&&pd>0&&pd<=1000?pd:1;
  if(m.estUn==="mL"&&m.doseUn==="gotas"){const g=+m.gotasMl;return q/(g>=1&&g<=100?g:20)}
  return q;
}
const medArred=x=>Math.round(x*1000)/1000;
/* saldo, uso por dia, dias até acabar e a data; null quando o estoque não foi informado */
function medEst(m){
  if(m.estoque===""||m.estoque==null||isNaN(+m.estoque))return null;
  const saldo=+m.estoque,dosesDia=medHoras(m.horarios).length,usoDia=medArred(dosesDia*medConsumo(m));
  const dias=usoDia>0?Math.floor(saldo/usoDia+1e-9):null;
  return {saldo,un:MED_UN[m.estUn==="mL"?"mL":"un"],dosesDia,usoDia,dias,acaba:dias==null?"":addDaysIso(hojeIso(),dias)};
}
const medNum=x=>String(medArred(x)).replace(".",",");
/* texto curto: "18 unidade(s) · 2 por dia · acaba em 9 dias (20/12)" */
function medEstTxt(m){
  const e=medEst(m);if(!e)return "estoque não informado";
  return `${medNum(e.saldo)} ${e.un}`+(e.usoDia?` · usa ${medNum(e.usoDia)} ${e.un} por dia · `+(e.dias===0?"acabou":`dura ${e.dias} dia(s), até ${brDate(e.acaba).slice(0,5)}`):" · sem horário fixo");
}
/* cor do aviso: 3 acabou, 2 até 5 dias, 1 até 10 dias */
const medEstNivel=m=>{const e=medEst(m);return !e||e.dias==null?0:e.dias<=0?3:e.dias<=5?2:e.dias<=10?1:0};
const medEstPode=()=>podeEd("pres")||podeEd("res");
/* contagem e forma de medir o estoque (quem edita a prescrição) */
function medEstoqueAbrir(rid,mid,depois){
  const r=resAll().find(x=>x.id===rid),m=r&&(r.meds||[]).find(x=>x.id===mid);if(!m)return;
  if(!medEstPode())return toast("Seu perfil não altera o estoque. Peça à enfermagem.",true);
  const op=(L,v)=>L.map(([k,l])=>`<option value="${k}" ${v===k?"selected":""}>${l}</option>`).join("");
  const ov=openModal(`<h3>Estoque — ${esc(m.nome)}</h3><p class="sub">${esc(resNome(r))}. Informe o que foi contado agora; cada dose registrada como “Administrado” desconta do saldo.</p>
   <div class="row"><div><label>Saldo atual</label><input type="number" min="0" step="any" id="mee" value="${esc(m.estoque??"")}"></div><div><label>Medido em</label><select id="meu">${op([["un","unidades (comprimido, cápsula, ampola…)"],["mL","mL (frasco)"]],m.estUn==="mL"?"mL":"un")}</select></div></div>
   <div class="row"><div><label>Quanto vai em cada dose</label><input type="number" min="0" step="any" id="mep" value="${esc(m.porDose??1)}"></div><div><label>Em</label><select id="med">${op([["un","unidades"],["gotas","gotas"],["mL","mL"]],m.doseUn||"un")}</select></div><div id="megw"><label>Gotas em 1 mL</label><input type="number" min="1" id="meg" value="${esc(m.gotasMl||20)}"><div class="sub">Conforme a bula. Padrão: 20.</div></div></div>
   <div class="callout sand" id="meprev" style="margin-top:8px"></div><div class="err" id="meerr"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="b sec" id="mecx">Cancelar</button><button class="b" id="meok">Salvar</button></div>`);
  const g=s=>ov.querySelector(s);
  const lido=()=>{const u=g("#meu").value,du=u==="un"?"un":g("#med").value;return {estoque:g("#mee").value===""?"":+g("#mee").value,estUn:u,porDose:g("#mep").value===""?1:+g("#mep").value,doseUn:du,gotasMl:+g("#meg").value||20}};
  const prev=()=>{const u=g("#meu").value;g("#med").disabled=u==="un";if(u==="un")g("#med").value="un";g("#megw").style.display=u==="mL"&&g("#med").value==="gotas"?"":"none";g("#meprev").textContent="Com estes números: "+medEstTxt({...m,...lido()})+"."};
  ov.querySelectorAll("input,select").forEach(i=>i.addEventListener("input",prev));prev();
  g("#mecx").onclick=()=>ov.remove();
  g("#meok").onclick=()=>{
    const v=lido();
    if(v.estoque!==""&&(!(v.estoque>=0)||v.estoque>100000))return g("#meerr").textContent="Confira o saldo.";
    if(!(v.porDose>0)||v.porDose>1000)return g("#meerr").textContent="Confira quanto vai em cada dose.";
    if(!(v.gotasMl>=1&&v.gotasMl<=100))return g("#meerr").textContent="Confira as gotas em 1 mL.";
    v.estoque=v.estoque===""?"":medArred(v.estoque);
    resSave(resAll().map(x=>x.id===rid?{...x,meds:(x.meds||[]).map(y=>y.id===mid?{...y,...v}:y)}:x));
    ov.remove();toast("Estoque salvo.");if(depois)depois();
  };
}
