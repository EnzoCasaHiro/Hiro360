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
/* ---------- entrada de remédios e itens do residente (coleção entmed; quem edita a prescrição) ----------
   {rid,medId,data,item,qtd,un,marca,nota,forn,aquis,valor,obs,por,em}. Remédio da prescrição: a quantidade soma no saldo dele.
   "Comprado pela casa" fica separado para cobrar da família. O servidor confere o formato (lib/permissoes.js, entradaLimpa). */
const ENT_AQUIS={familia:"Trazido pela família",casa:"Comprado pela casa (cobrar da família)",doacao:"Doação",outro:"Outro"};
const entDe=rid=>xs("entmed").filter(e=>e.rid===rid).sort((a,b)=>(b.data||"").localeCompare(a.data||"")||(b.em||"").localeCompare(a.em||""));
// total comprado pela casa no mês (AAAA-MM), para cobrar da família
const entCobrar=(rid,ym)=>entDe(rid).filter(e=>e.aquis==="casa"&&(e.data||"").slice(0,7)===ym).reduce((s,e)=>s+(+e.valor||0),0);
// soma (ou tira, com sinal -1) a quantidade no saldo do remédio; estoque não informado começa do zero
function entNoSaldo(rid,medId,qtd,sinal,estUn){
  resSave(resAll().map(x=>x.id!==rid?x:{...x,meds:(x.meds||[]).map(m=>{if(m.id!==medId)return m;
    const base=m.estoque===""||m.estoque==null||isNaN(+m.estoque)?0:+m.estoque,o={...m,estoque:medArred(Math.max(0,base+sinal*qtd))};if(estUn&&!medEst(m))o.estUn=estUn;return o})}));
}
function medEntradaAbrir(rid,depois){
  const r=resAll().find(x=>x.id===rid);if(!r)return;
  if(!medEstPode())return toast("Seu perfil não registra entrada de remédios. Peça à enfermagem.",true);
  const M=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso());
  const ov=openModal(`<h3>Entrada de remédio ou item — ${esc(resNome(r))}</h3><p class="sub">O que chegou para este residente. Remédio da prescrição: a quantidade soma no estoque dele.</p>
   <div class="row"><div style="flex:2"><label>Item *</label><select id="enm">${M.map(m=>`<option value="${esc(m.id)}">${esc(m.nome||"")}${m.dose?" "+esc(m.dose):""}</option>`).join("")}<option value="">Outro item (fralda, pomada, suplemento…)</option></select></div>
    <div id="enow" style="flex:2"><label>Nome do item *</label><input id="eno" maxlength="200"></div></div>
   <div class="row"><div><label>Data da entrada *</label><input type="date" id="end" value="${hojeIso()}" max="${hojeIso()}"></div><div><label>Quantidade *</label><input type="number" min="0" step="any" id="enq"></div>
    <div><label>Unidade</label><select id="enu"><option value="un">unidades</option><option value="mL">mL</option></select><input id="enu2" maxlength="20" placeholder="ex.: pacote, caixa" style="display:none"></div></div>
   <div class="row"><div style="flex:2"><label>Como chegou *</label><select id="ena">${Object.entries(ENT_AQUIS).map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div><div><label>Valor total (R$)</label><input type="number" min="0" step="0.01" id="env"></div></div>
   <div class="row"><div><label>Marca</label><input id="enma" maxlength="200"></div><div><label>Nº da nota</label><input id="enn" maxlength="60"></div><div><label>Fornecedor</label><input id="enf" maxlength="200" placeholder="farmácia, família…"></div></div>
   <label>Descrição / observação</label><textarea id="eno2" rows="2" maxlength="1000"></textarea>
   <div class="callout sand" id="enprev" style="margin-top:8px"></div><div class="err" id="enerr"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="b sec" id="encx">Cancelar</button><button class="b" id="enok">Salvar entrada</button></div>`);
  const g=s=>ov.querySelector(s),med=()=>M.find(m=>m.id===g("#enm").value);
  const prev=()=>{const m=med(),e=m&&medEst(m);g("#enow").style.display=m?"none":"";g("#enu").style.display=m?"":"none";g("#enu2").style.display=m?"none":"";
    if(e){g("#enu").value=m.estUn==="mL"?"mL":"un";g("#enu").disabled=true}else g("#enu").disabled=false;
    g("#env").closest("div").style.opacity=g("#ena").value==="casa"?"1":".6";
    const q=+g("#enq").value;g("#enprev").textContent=!m?"Item fora da prescrição: fica registrado, sem estoque.":!(q>0)?"Estoque atual: "+medEstTxt(m)+".":"Depois da entrada: "+medEstTxt({...m,estoque:medArred((e?e.saldo:0)+q),estUn:g("#enu").value})+"."};
  ov.querySelectorAll("input,select").forEach(i=>i.addEventListener("input",prev));prev();
  g("#encx").onclick=()=>ov.remove();
  g("#enok").onclick=()=>{
    const er=t=>g("#enerr").textContent=t,m=med(),q=+g("#enq").value,d=g("#end").value,v=g("#env").value===""?0:+g("#env").value,aq=g("#ena").value;
    const item=m?(m.nome||"")+(m.dose?" "+m.dose:""):g("#eno").value.trim(),un=m?g("#enu").value:(g("#enu2").value.trim()||"un");
    if(!item)return er("Informe o nome do item.");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>hojeIso())return er("Confira a data da entrada (não pode ser depois de hoje).");
    if(!(q>0)||q>100000)return er("Informe a quantidade que chegou.");
    if(!/^[\wÀ-ÿ .]{1,20}$/.test(un))return er("Unidade: use só letras e números (ex.: pacote).");
    if(!(v>=0)||v>1000000)return er("Confira o valor.");
    if(aq==="casa"&&!(v>0))return er("Comprado pela casa: informe o valor, para cobrar da família.");
    const id="en"+Date.now().toString(36)+uid8();
    put("entmed",id,{rid,medId:m?m.id:"",data:d,item,qtd:medArred(q),un,marca:g("#enma").value.trim(),nota:g("#enn").value.trim(),forn:g("#enf").value.trim(),aquis:aq,valor:medArred(v),obs:g("#eno2").value.trim(),por:(typeof f4Quem==="function"&&f4Quem())||"",em:new Date().toISOString()});
    if(m)entNoSaldo(rid,m.id,q,1,un);
    ov.remove();toast(m?"Entrada salva e somada ao estoque.":"Entrada salva.");if(depois)depois();
  };
}
// apaga uma entrada lançada errada; a quantidade sai do estoque do remédio
async function medEntradaApagar(id,depois){
  const e=(S.entmed||{})[id];if(!e)return;
  if(!medEstPode())return toast("Seu perfil não apaga entradas. Peça à enfermagem.",true);
  if(!await askConfirm(`Apagar a entrada de ${medNum(e.qtd)} ${e.un} de ${e.item}?${e.medId?" A quantidade sai do estoque do remédio.":""}`,"Apagar"))return;
  del("entmed",id);if(e.medId)entNoSaldo(e.rid,e.medId,+e.qtd||0,-1);
  toast("Entrada apagada.");if(depois)depois();
}
// últimas entradas do residente e o que a casa comprou no mês (para cobrar da família)
function entHtml(rid,attr){
  const L=entDe(rid),ym=hojeIso().slice(0,7),tot=entCobrar(rid,ym),pode=medEstPode();
  return `<div class="card"><div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap"><h3 style="margin:0">Entradas de remédios e itens</h3>${pode?`<button class="b sm" ${attr}="${esc(rid)}">Registrar entrada</button>`:""}</div>
   <p class="sub">Comprado pela casa neste mês (cobrar da família): <b>${esc(fmtBRL(tot))}</b></p>
   ${L.length?L.slice(0,15).map(e=>`<div class="doc"><div class="grow"><div class="nm">${esc(brDate(e.data))} · ${esc(e.item)} — ${esc(medNum(e.qtd))} ${esc(e.un==="un"?"unidade(s)":e.un)}</div>
    <div class="sub">${esc(ENT_AQUIS[e.aquis]||"Outro")}${e.valor?" · "+esc(fmtBRL(e.valor)):""}${e.marca?" · "+esc(e.marca):""}${e.nota?" · nota "+esc(e.nota):""}${e.forn?" · "+esc(e.forn):""}${e.por?" · por "+esc(e.por):""}${e.obs?" · "+esc(e.obs):""}</div></div>
    ${pode?`<button class="b sec sm" data-entdel="${esc(e.id)}" title="Apagar entrada lançada errada">Apagar</button>`:""}</div>`).join("")+(L.length>15?`<p class="sub">Mostrando as 15 mais recentes de ${L.length}.</p>`:""):`<div class="empty">Nenhuma entrada registrada.</div>`}</div>`;
}
