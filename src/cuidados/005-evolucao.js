/* ---------- evolução (mesmo registro do Prontuário: evo_AAAA) ---------- */
function ccEvo(r){
  // sem "visualiza evoluções de outros usuários": na Central aparecem só as escritas com o nome da própria pessoa
  const eu=estNorm(ccQuem()),so=!ruExtras().verEvo&&!ACC.gestor;
  const L=evoAll().filter(e=>e.res===r.id&&(!so||(eu&&estNorm(e.prof||"").startsWith(eu)))).sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||""))).slice(0,20);
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Evolução</h3>${ccEvoOk()?`<button class="b" id="ccevo">Nova evolução</button>`:""}</div>
   ${L.length?L.map(e=>`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(e.data))} ${esc(e.hora||"")}</b><span class="sub">${esc(e.cat||"")}${e.prof?" · "+esc(e.prof):""}</span>${e.interc?`<span class="cc-chip al">Intercorrência</span>`:""}</div><div class="cc-txt">${esc(e.texto||"")}</div></div>`).join(""):`<div class="empty">Nenhuma evolução registrada.</div>`}
   ${so?`<p class="sub">Você vê só as evoluções escritas por você.</p>`:""}
   ${L.length===20?`<p class="sub">Mostrando as 20 mais recentes. O histórico completo fica no Prontuário.</p>`:""}</div>`;
}
/* abre a janela de sempre, já como "Cuidador" e com o nome de quem está logado */
function ccNovaEvo(r){
  if(ruExtras().exigeSv&&!ACC.gestor&&!((xmcfg("pres").vitais)||[]).some(x=>x.res===r.id&&x.data===hojeIso())){toast("Afira os sinais vitais de hoje antes de escrever a evolução.",true);return ccNovo("pres","vitais",r.id)}
  openEvolucao(r.id);
  const c=$("evc"),p=$("evp");if(c)c.value="Cuidador";if(p&&!p.value)p.value=ccQuem();
}
