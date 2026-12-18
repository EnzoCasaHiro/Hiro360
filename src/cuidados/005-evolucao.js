/* ---------- evolução (mesmo registro do Prontuário: evo_AAAA) ---------- */
/* período mostrado: por padrão os últimos 8 dias; dá para ver mais ou menos tempo, toda a estadia ou um período escolhido */
const CC_EVOP=[["3","Últimos 3 dias"],["8","Últimos 8 dias"],["15","Últimos 15 dias"],["30","Últimos 30 dias"],["60","Últimos 60 dias"],["90","Últimos 90 dias"],["tudo","Toda a estadia"],["per","Escolher período"]];
function ccEvoPeriodo(r){
  const h=hojeIso(),p=CC.evoP||"8";
  if(p==="tudo")return [r.entrada||"0000-01-01",h];
  if(p==="per")return [CC.evoDe||addDaysIso(h,-7),CC.evoAte||h];
  return [addDaysIso(h,-(+p-1)),h];
}
function ccEvo(r){
  // sem "visualiza evoluções de outros usuários": na Central aparecem só as escritas com o nome da própria pessoa
  const eu=estNorm(ccQuem()),so=!ruExtras().verEvo&&!ACC.gestor,[de,ate]=ccEvoPeriodo(r);
  const T=evoAll().filter(e=>e.res===r.id&&(!so||(eu&&estNorm(e.prof||"").startsWith(eu)))&&(e.data||"")>=de&&(e.data||"")<=ate).sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||"")));
  const L=T.slice(0,300),ni=T.filter(e=>e.interc).length;
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Evolução</h3>${ccEvoOk()?`<button class="b" id="ccevo">Nova evolução</button>`:""}</div>
   <div class="row" style="align-items:flex-end;margin-top:8px"><div><label>Mostrar</label><select id="ccevop">${CC_EVOP.map(([k,l])=>`<option value="${k}" ${(CC.evoP||"8")===k?"selected":""}>${l}</option>`).join("")}</select></div>
    ${CC.evoP==="per"?`<div><label>De</label><input type="date" id="ccevode" value="${esc(de)}"></div><div><label>Até</label><input type="date" id="ccevoate" value="${esc(ate)}"></div>`:""}
    <div class="sub" style="padding-bottom:10px">${T.length} registro(s) de ${esc(brDate(de))} a ${esc(brDate(ate))}${ni?` · <b style="color:#c62828">${ni} intercorrência(s)</b>`:""}</div></div>
   ${L.length?L.map(e=>`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(e.data))} ${esc(e.hora||"")}</b><span class="sub">${esc(e.cat||"")}${e.prof?" · "+esc(e.prof):""}</span>${e.interc?`<span class="cc-chip al">Intercorrência</span>`:""}</div><div class="cc-txt">${esc(e.texto||"")}</div></div>`).join(""):`<div class="empty">Nenhuma evolução neste período.</div>`}
   ${so?`<p class="sub">Você vê só as evoluções escritas por você.</p>`:""}
   ${T.length>L.length?`<p class="sub">Mostrando as ${L.length} mais recentes. Para ver tudo, use a aba Relatório.</p>`:""}</div>`;
}
function ccEvoBind(){
  const p=$("ccevop");if(p)p.onchange=()=>{CC.evoP=p.value;ccRender(true)};
  const d=$("ccevode"),a=$("ccevoate");
  if(d)d.onchange=()=>{if(d.value){CC.evoDe=d.value;ccRender(true)}};
  if(a)a.onchange=()=>{if(a.value){CC.evoAte=a.value;ccRender(true)}};
}
/* frases prontas: um toque acrescenta a frase ao texto (a pessoa completa ou corrige o que precisar) */
const CC_FRASES=[
  ["Humor e comportamento",["Calma e colaborativa.","Comunicativa, interagiu com a equipe.","Sonolenta durante o período.","Agitada no período; acolhida com conversa.","Desorientada no tempo e no espaço.","Chorosa; recebeu acolhimento."]],
  ["Alimentação e hidratação",["Aceitou bem a refeição (100%).","Aceitou parte da refeição (cerca de 50%).","Recusou a refeição; oferecida alternativa.","Ingeriu bem os líquidos oferecidos.","Baixa aceitação de líquidos; incentivada a beber.","Sem engasgos durante a refeição."]],
  ["Higiene e pele",["Banho realizado com auxílio.","Banho realizado sem intercorrências.","Higiene oral realizada.","Pele íntegra.","Hidratação da pele realizada.","Troca de fralda realizada."]],
  ["Eliminações",["Diurese presente, de aspecto normal.","Evacuação presente, de aspecto normal.","Sem evacuação no período.","Diurese concentrada; comunicada à enfermagem."]],
  ["Sono e repouso",["Dormiu bem durante a noite.","Sono agitado, acordou várias vezes.","Repousou no período da tarde."]],
  ["Mobilidade e segurança",["Deambulou com auxílio.","Deambulou com andador sob supervisão.","Mudança de decúbito realizada.","Permaneceu na poltrona/cadeira no período.","Sem quedas no período."]],
  ["Atividades e visitas",["Participou da atividade proposta.","Não quis participar da atividade.","Recebeu visita de familiar.","Assistiu TV/ouviu música."]],
  ["Queixas e comunicações",["Sem queixas no período.","Queixou-se de dor; comunicada à enfermagem.","Medicação administrada conforme prescrição.","Família comunicada."]]];
/* abre a janela de sempre, já como "Cuidador" e com o nome de quem está logado; no tablet a janela fica grande */
function ccNovaEvo(r){
  if(ruExtras().exigeSv&&!ACC.gestor&&!((xmcfg("pres").vitais)||[]).some(x=>x.res===r.id&&x.data===hojeIso())){toast("Afira os sinais vitais de hoje antes de escrever a evolução.",true);return ccNovo("pres","vitais",r.id)}
  openEvolucao(r.id);
  const c=$("evc");if(c)c.value="Cuidador";
  const t=$("evt"),ov=t&&t.closest(".ov");if(!t||!ov)return;
  ov.classList.add("cc-evo-ov");
  const box=document.createElement("div");box.className="cc-fr";
  box.innerHTML=`<div class="sub">Toque nas frases para montar o registro e complete com o que for preciso.</div>`+CC_FRASES.map(([g,L])=>`<h5>${esc(g)}</h5><div class="cc-frl">${L.map(f=>`<button type="button" data-ccfr="${esc(f)}">${esc(f)}</button>`).join("")}</div>`).join("");
  t.insertAdjacentElement("afterend",box);
  box.querySelectorAll("[data-ccfr]").forEach(b=>b.onclick=()=>{const f=b.dataset.ccfr,v=t.value.trim();t.value=v?(v+(/[.!?]$/.test(v)?" ":". ")+f):f;b.classList.add("on")});
}
