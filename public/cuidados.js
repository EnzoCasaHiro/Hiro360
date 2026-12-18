/* ================= CENTRAL DE CUIDADOS (área do cuidador) =================
   Endereço próprio: /cuidados. Esta pasta (src/cuidados/) vira public/cuidados.js, que a página
   public/cuidados.html carrega depois do public/app.js (login, dados e permissões são os mesmos do sistema geral).
   As permissões continuam as do perfil (conferidas no servidor): a Central só mostra e grava o que o perfil
   já permite nas telas Residentes, Prontuário e Cuidados e rotina.
   Os dados são os mesmos dessas telas: medicação do dia (medreg), evolução (evo_AAAA), sinais vitais,
   glicemia, eliminações, refeições, líquidos, mudança de posição (config/x_m_pres) e banho (config/x_m_agenda). */
const CC={sel:"",tab:"med",q:"",banhoPara:"",pag:"res",ina:false};
const CC_PAGS=[["res","Residentes","heart"],["med","Medicamentos","pill"],["pla","Plantão","clock"],["rec","Receitas","receipt"]];
const CC_TABS=[["med","Medicação"],["evo","Evolução"],["vit","Sinais vitais"],["rot","Rotina"]];
const ccPode=()=>["res","pres","cuid"].some(podeVer);
const ccEvoOk=()=>["res","pres","cuid","admres"].some(podeEd);
const ccQuem=()=>(typeof f4Quem==="function"&&f4Quem())||"";
(function(){
  const st=document.createElement("style");
  st.textContent=`body.cc-on aside,body.cc-on #xzbar{display:none!important}
  body.cc-on main{max-width:1180px;padding:12px 12px 70px}body.cc-on{overflow-x:hidden}
  .cc-cab{background:var(--card);border-bottom:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.04);width:100vw;margin:-12px 0 14px calc(50% - 50vw);padding:10px 16px 0}
  .cc-cab1{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-bottom:4px;max-width:1180px;margin:0 auto}.cc-cab1 img{height:36px}.cc-cab1 b{font-size:17px;color:var(--ok-tx)}.cc-cab1 .grow{flex:1}.cc-cab1 .sub{font-size:12.5px}
  .cc-cab .navx{border-top:1px solid var(--line);margin:0 -16px;padding:0 6px}
  .cc-cab .navx>:first-child{margin-left:auto}.cc-cab .navx>:last-child{margin-right:auto}
  .cc-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
  .cc-res{display:flex;gap:12px;align-items:flex-start;text-align:left;background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:14px;cursor:pointer;color:var(--ink);font:inherit}
  .cc-res:hover{border-color:var(--verde-medio)}
  .cc-foto{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:none;background:var(--verde-palido);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;color:var(--verde-medio)}
  .cc-nome{font-weight:700;font-size:16px}.cc-info{color:var(--mute);font-size:12.5px;margin-top:2px}
  .cc-chip{display:inline-block;padding:2px 9px;border-radius:20px;font-size:12px;margin:5px 4px 0 0;background:var(--verde-palido);color:var(--ok-tx)}
  .cc-chip.al{background:#f8d7d3;color:#8a1c12}.cc-chip.av{background:#fbeccb;color:#6b4a0e}
  #ccresmenu{position:fixed;z-index:40;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:6px;min-width:270px}
  #ccresmenu button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;background:none;color:var(--ink);font:inherit;font-size:14px;padding:10px 12px;border-radius:8px;cursor:pointer}
  #ccresmenu button:hover{background:var(--verde-palido);color:var(--ok-tx)}#ccresmenu .i{width:18px;height:18px;color:var(--verde-medio)}
  .cc-barra{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.cc-barra #ccq{flex:0 1 340px;margin:0}.cc-barra .grow{flex:1}
  .cc-linha{display:flex;gap:14px;align-items:center;border-bottom:1px solid var(--line);padding:12px 0}.cc-linha:last-child{border-bottom:0}
  .cc-esq{display:flex;gap:14px;align-items:center;flex:0 1 380px;min-width:240px;background:none;border:0;text-align:left;cursor:pointer;color:var(--ink);font:inherit;padding:0}
  .cc-esq .cc-foto{width:72px;height:72px;font-size:26px}.cc-tit{color:var(--verde-medio);font-size:18px;font-weight:600}.cc-esq:hover .cc-tit{text-decoration:underline}
  .cc-lks{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 10px}
  .cc-lk{display:flex;gap:8px;align-items:center;background:none;border:0;border-bottom:1px solid var(--line);padding:7px 4px;text-align:left;cursor:pointer;color:var(--ink);font:inherit;font-size:13.5px}
  .cc-lk:hover{color:var(--verde-medio)}.cc-lk svg{width:16px;height:16px;flex:none}
  .cc-lado{flex:none}
  @media (max-width:760px){.cc-linha{flex-wrap:wrap}.cc-esq{flex-basis:100%}.cc-lado{display:none}}
  .cc-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}
  .cc-tabs button{flex:1;min-width:0;padding:12px 4px;font-size:14px!important;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
  .cc-tabs button.on{background:var(--verde-medio);border-color:var(--verde-medio);color:#fff}
  .cc-item{border-bottom:1px solid var(--line);padding:11px 0}.cc-item:last-child{border-bottom:0}
  .cc-item .cc-l1{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.cc-hora{font-weight:700;font-size:16px;min-width:52px}
  .cc-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  body.cc-on .b{min-height:40px}
  .cc-txt{white-space:pre-wrap;margin-top:4px}`;
  document.head.appendChild(st);
})();
function ccTopo(){
  const d=new Date(),plantao=d.getHours()>=7&&d.getHours()<19?"Plantão diurno":"Plantão noturno",rod=/^rod_/.test(String(ROUTE));
  return `<header class="cc-cab"><div class="cc-cab1"><img src="/logo.png" alt="Casa Hiro"><b>Central de Cuidados</b><span class="grow"></span><span class="sub">${esc(ccQuem())}${ccQuem()?" · ":""}${esc(brDate(hojeIso()))} · ${plantao}</span></div>
   <nav class="navx">${CC_PAGS.map(([k,l,i])=>k==="res"?`<button id="ccresbtn" class="${(!rod&&CC.pag===k)||ROUTE==="rod_rdc"?"on":""}">${ic(i)}<span>${l} ▾</span></button>`:`<button data-ccpag="${k}" class="${!rod&&CC.pag===k?"on":""}">${ic(i)}<span>${l}</span></button>`).join("")}<span id="ccadm"></span>
    <button id="ccajuda">${ic("help")}<span>Ajuda</span></button><button id="cctroca">${ic("users")}<span>Trocar área</span></button>${RT.db?`<button id="cclock">${ic("lock")}<span>Bloquear</span></button>`:""}${window.HOST&&HOST.sair?`<button id="ccsair">${ic("power")}<span>Sair</span></button>`:""}</nav></header>`;
}
const ccFoto=r=>{const f=typeof xrFoto==="function"?xrFoto(r.id):"";return f&&/^data:image\//.test(f)?`<img class="cc-foto" src="${esc(f)}" alt="">`:`<div class="cc-foto">${esc(resNome(r).slice(0,1).toUpperCase())}</div>`};
/* a janela de boas-vindas lista as telas do Departamento Pessoal: na Central ela não abre sozinha */
if(typeof xqTutorial==="function"){const _tutCC=xqTutorial;xqTutorial=function(forca){if(!forca)return;return _tutCC.apply(this,arguments)}}
/* ---------- lista de residentes: filtro, cadastro e um cartão por residente (com os avisos e atalhos) ---------- */
const CC_LINKS=[["ficha","Dados gerais","clipboard"],["med","Medicamentos","pill"],["evo","Evolução","edit"],["vit","Sinais vitais","heart"],["rot","Rotina","clock"],["paisi","PAISI","sheet"]];
function ccLista(){
  const h=hojeIso(),q=estNorm(CC.q),sl=marSlots(h);
  const L=resAll().filter(r=>(CC.ina?!resAtivo(r):resAtivo(r))&&(!q||estNorm(resNome(r)+" "+(r.nome||"")+" "+(r.quarto||"")).includes(q))).sort((a,b)=>resNome(a).localeCompare(resNome(b),"pt"));
  const cards=L.map(r=>{
    const at=resAtivo(r),s=at?sl.filter(x=>x.r.id===r.id):[],pend=s.filter(x=>!S.medreg[x.id]).length,atr=s.filter(x=>ccAtrasada(x,h)).length;
    const acab=at?(r.meds||[]).filter(m=>(!m.fim||m.fim>=h)&&medEstNivel(m)>=2).length:0,v=at?xpUlt("vitais",r.id):null,fl=v?xpVitaisFlags(v):[],evo=at?evoAll().filter(e=>e.res===r.id&&e.data===h).length:0,id=idadeDe(r.nasc);
    const links=CC_LINKS.filter(([k])=>at||k==="ficha").map(([k,l,i])=>`<button class="cc-lk" data-cclk="${esc(r.id)}|${k}">${ic(i)}<span>${l}</span></button>`).join("");
    return `<div class="cc-linha"><button class="cc-esq" data-${at?"ccr":"ccfi"}="${esc(r.id)}">${ccFoto(r)}<div><div class="cc-tit">${r.quarto?esc(r.quarto)+" - ":""}${esc(resNome(r))}</div>
      <div class="cc-info"><b>Entrada:</b> ${r.entrada?esc(brDate(r.entrada)):"—"} &nbsp;<b>Idade:</b> ${id!==""?id:"—"}<br><b>Dieta:</b> ${esc(r.dieta||"geral")} &nbsp;<b>${esc(GRAU_CURTO[r.grau]||"")}</b>${at?"":` &nbsp;<b>${esc(r.sit||"")}</b>`}</div>
      <div>${(r.alergias||"").trim()?`<span class="cc-chip al">Alergia</span>`:""}${atr?`<span class="cc-chip al">${atr} dose(s) atrasada(s)</span>`:""}${pend-atr>0?`<span class="cc-chip av">${pend-atr} dose(s) a dar</span>`:""}${fl.length?`<span class="cc-chip al">Sinais vitais alterados</span>`:""}${acab?`<span class="cc-chip al">${acab} remédio(s) acabando</span>`:""}${at?`<span class="cc-chip">${evo?evo+" evolução(ões) hoje":"Sem evolução hoje"}</span>`:""}</div></div></button>
     <div class="cc-lks">${links}</div><div class="cc-lado"><button class="b sec sm" data-ccfi="${esc(r.id)}" title="Abrir a ficha cadastral">${ic(rfPode()?"edit":"eye")}</button></div></div>`;
  }).join("");
  return `<div class="card cc-barra"><input id="ccq" placeholder="Filtrar por nome ou leito" value="${esc(CC.q)}"><label class="rf-ck"><input type="checkbox" id="ccina" ${CC.ina?"checked":""}><span>Inativos</span></label><span class="grow"></span>
    ${rfPode()?`<button class="b" id="ccnovo">${ic("plus")} Cadastro de Residente</button>`:""}</div>
   <div class="card">${cards||`<div class="empty">${q?"Nenhum residente com esse nome.":CC.ina?"Nenhum residente inativo.":"Nenhum residente ativo cadastrado."}</div>`}</div>`;
}
/* ---------- residente aberto: cabeçalho e abas ---------- */
function ccResidente(r){
  const id=idadeDe(r.nasc),al=(r.alergias||"").trim();
  const corpo=({med:ccMed,evo:ccEvo,vit:ccVit,rot:ccRot}[CC.tab]||ccMed)(r);
  return `<button class="b sec sm" id="ccvolta">‹ Todos os residentes</button>
   <div class="card" style="margin-top:10px;display:flex;gap:14px;align-items:center">${ccFoto(r)}<div style="flex:1"><h2 style="margin:0">${esc(resNome(r))}</h2>
    <div class="cc-info">${[r.quarto?"Quarto "+esc(r.quarto):"",id!==""?id+" anos":"",GRAUS[r.grau]?esc(GRAUS[r.grau]):"",r.dieta?"Dieta "+esc(r.dieta):""].filter(Boolean).join(" · ")}</div>
    ${al?`<div class="cc-chip al" style="margin-top:6px">Alergias: ${esc(al)}</div>`:""}${(r.riscos||[]).length?`<div class="cc-chip av" style="margin-top:6px">Riscos: ${esc(r.riscos.join(", "))}</div>`:""}
    ${(r.cuidados||"").trim()?`<div class="cc-info" style="margin-top:6px"><b>Cuidados:</b> ${esc(r.cuidados)}</div>`:""}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="b sec sm" data-ccfi="${esc(r.id)}">${ic("clipboard")} Ficha</button><button class="b sec sm" data-cclk="${esc(r.id)}|paisi">${ic("sheet")} PAISI</button></div></div>
   <div class="cc-tabs">${CC_TABS.map(([k,l])=>`<button class="${CC.tab===k?"on":""}" data-cctab="${k}">${l}</button>`).join("")}</div>${corpo}`;
}
/* ---------- medicação de hoje (mesmo registro da tela Cuidados e rotina: medreg) ---------- */
/* atrasada depois do tempo definido em Empresa (padrão 30 minutos) */
const ccAtrasada=(s,data)=>{if(S.medreg[s.id]||!s.h)return false;const h=hojeIso(),t=Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30;return data<h||(data===h&&minDe(s.h)+t<=minDe(agoraHM()))};
function ccMed(r){
  const h=hojeIso();MAR.data=h;
  const s=marSlots(h).filter(x=>x.r.id===r.id),ed=podeEd("cuid");
  return `<div class="card"><h3 style="margin-top:0">Medicação de hoje</h3>${ccQuemAdm(ed)}
   ${s.length?s.map(x=>ccDoseLinha(x,h,ed,false)).join(""):`<div class="empty">Nenhum medicamento prescrito para hoje.</div>`}</div>${ccEstoque(r)}${entHtml(r.id,"data-ccent")}`;
}
/* estoque dos remédios deste residente: saldo, uso por dia e quando acaba */
function ccEstoque(r){
  const M=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso()),pode=medEstPode();if(!M.length)return "";
  return `<div class="card"><h3 style="margin-top:0">Estoque dos remédios</h3>${M.map(m=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span>${n?`<span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>`:""}${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join("")}
   <p class="sub">Cada dose registrada como “Administrado” desconta do saldo. ${pode?"":"Para corrigir a contagem, peça à enfermagem."}</p></div>`;
}
/* "quem está administrando": já vem com o integrante ligado à conta */
function ccQuemAdm(ed){
  if(!MAR.por){const v=typeof xoC==="function"?(xoC().vinculos||{})[ACC.uid]:"";if(v&&S.integrantes[v])MAR.por=v}
  return ed?`<label>Quem está administrando *</label><select id="ccpor"><option value=""></option>${xIntegOpts(MAR.por,true)}</select>`:`<p class="sub">Seu perfil só consulta a medicação.</p>`;
}
/* uma dose: horário, remédio, situação e botões (comRes: mostra o residente, para a lista de todos) */
function ccDoseLinha(x,h,ed,comRes){
    const g=S.medreg[x.id],atr=ccAtrasada(x,h),st=g?MAR_ST[g.status]:null,quem=g&&S.integrantes[g.por]?nomeInteg(S.integrantes[g.por]):"";
    return `<div class="cc-item"><div class="cc-l1"><span class="cc-hora">${esc(x.h||"—")}</span>${comRes?`<a href="#" data-ccr="${esc(x.r.id)}"><b>${esc(resNome(x.r))}</b></a>${(x.r.alergias||"").trim()?`<span class="cc-chip al">Alergia</span>`:""}`:""}<b>${esc(x.m.nome||"")}</b><span class="sub">${esc([x.m.dose,x.m.via].filter(Boolean).join(" · "))}</span>${x.m.controlado?`<span class="cc-chip av">Controlado</span>`:""}</div>
     ${x.m.obs?`<div class="sub">${esc(x.m.obs)}</div>`:""}
     <div class="cc-acoes">${g?`<span class="cc-chip ${g.status==="dado"?"":"al"}">${esc(st?st[0]:g.status)}${g.em?" às "+esc(new Date(g.em).toTimeString().slice(0,5)):""}${quem?" · "+esc(quem):""}</span>${g.obs?`<span class="sub">${esc(g.obs)}</span>`:""}${ed?`<button class="b sec sm" data-ccm="${esc(x.id)}|desfaz">Desfazer</button>`:""}`
      :(atr?`<span class="cc-chip al">Atrasada</span>`:"")+(ed?`<button class="b sm" data-ccm="${esc(x.id)}|dado">Administrado</button><button class="b sec sm" data-ccm="${esc(x.id)}|recusado">Recusou</button><button class="b sec sm" data-ccm="${esc(x.id)}|indisponivel">Não disponível</button>`:"")}</div></div>`;
}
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
/* ---------- rotina: eliminação, refeição, líquidos, mudança de posição (config/x_m_pres) e banho (config/x_m_agenda) ---------- */
const CC_ROT=[["elim","Eliminação",x=>[x.tipo,x.asp].filter(Boolean).join(" — ")],["aceitacao","Refeição",x=>`${x.ref||""}: comeu ${x.pct??"?"}%`],["hidrico","Líquidos",x=>`entrou ${+x.ent||0} mL · saiu ${+x.sai||0} mL${x.obs?" ("+x.obs+")":""}`],["decubito","Mudança de posição",x=>x.pos||""]];
function ccRot(r){
  const h=hojeIso(),ed=ccEvoOk(),C=xmcfg("pres");
  const hoje=CC_ROT.flatMap(([k,l,t])=>(C[k]||[]).filter(x=>x.res===r.id&&x.data===h).map(x=>({l,hora:x.hora||"",txt:t(x)}))).sort((a,b)=>b.hora.localeCompare(a.hora));
  // o banho abre no residente aberto e em hoje; depois a pessoa pode trocar residente e data no próprio bloco
  if(CC.banhoPara!==r.id){CC.banhoPara=r.id;XM.sim.cl_banho=r.id;XM.sim.cp_banho=h}
  let banho="";try{banho=xdBanho.html()}catch(e){console.error(e)}
  return `<div class="card"><h3 style="margin-top:0">Registrar</h3>${ed?`<div class="cc-acoes">${CC_ROT.map(([k,l])=>`<button class="b sec" data-ccn="pres|${k}">${l}</button>`).join("")}</div>`:`<p class="sub">Seu perfil só consulta esses registros.</p>`}
   <h4 style="margin:14px 0 2px">Hoje</h4>${hoje.length?hoje.map(x=>`<div class="cc-item"><b>${esc(x.hora||"—")}</b> · ${esc(x.l)}: ${esc(x.txt)}</div>`).join(""):`<div class="empty">Nada registrado hoje.</div>`}</div>${banho}`;
}
/* ---------- Medicamentos: as doses de hoje de todos os residentes, por horário ---------- */
const CCM={filtro:"pend"};
function ccMedDia(){
  const h=hojeIso();MAR.data=h;
  const ed=podeEd("cuid"),todas=marSlots(h),pend=todas.filter(x=>!S.medreg[x.id]),atr=todas.filter(x=>ccAtrasada(x,h));
  const L=CCM.filtro==="atr"?atr:CCM.filtro==="pend"?pend:todas;
  return banner("","Medicamentos","Doses de hoje de todos os residentes, pela ordem do horário.","clipboard")+`<div class="card">
   <div class="stats"><div class="stat"><b>${todas.length-pend.length}</b><span>registradas</span></div><div class="stat ${pend.length?"warn":""}"><b>${pend.length}</b><span>a dar</span></div><div class="stat ${atr.length?"warn":""}"><b>${atr.length}</b><span>atrasadas</span></div></div>
   <div class="row" style="align-items:flex-end;margin-top:10px"><div><label>Mostrar</label><select id="ccmf">${[["pend","A dar"],["atr","Atrasadas"],["todas","Todas"]].map(([k,l])=>`<option value="${k}" ${CCM.filtro===k?"selected":""}>${l}</option>`).join("")}</select></div><div>${ccQuemAdm(ed)}</div></div>
   ${L.length?L.map(x=>ccDoseLinha(x,h,ed,true)).join(""):`<div class="empty">${CCM.filtro==="todas"?"Nenhum medicamento prescrito para hoje.":"Nada nesta lista agora."}</div>`}</div>${ccAcabando()}`;
}
/* remédios que acabam em até 10 dias, de todos os residentes (cada um tem o seu estoque) */
function ccAcabando(){
  const h=hojeIso(),L=resAtivos().flatMap(r=>(r.meds||[]).filter(m=>(!m.fim||m.fim>=h)&&medEstNivel(m)).map(m=>({r,m,e:medEst(m)}))).sort((a,b)=>a.e.dias-b.e.dias),pode=medEstPode();
  return `<div class="card"><h3 style="margin-top:0">Remédios acabando <span class="sub">(até 10 dias)</span></h3>${L.length?L.map(({r,m})=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><a href="#" data-ccr="${esc(r.id)}"><b>${esc(resNome(r))}</b></a><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span><span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join(""):`<div class="empty">Nenhum remédio acabando nos próximos 10 dias.</div>`}
   <p class="sub">Só entram os remédios com estoque informado. Para informar, use “Ajustar estoque” na aba Medicação de cada residente.</p></div>`;
}
/* ---------- Receitas: as receitas médicas cadastradas no Prontuário (config/x_m_pres → receitas) ---------- */
function ccReceitas(){
  return banner("","Receitas","Receitas médicas dos residentes. São as mesmas do Prontuário.","receipt")+xpRec();
}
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
/* ---------- desenho da tela e eventos ---------- */
function ccRender(keep){
  document.body.classList.remove("cc-esc","gated");document.body.classList.add("cc-on");
  const rod=/^rod_/.test(ROUTE),r=!rod&&CC.pag==="res"&&CC.sel&&resAll().find(x=>x.id===CC.sel&&resAtivo(x));if(!r)CC.sel="";
  let corpo;
  if(rod)corpo=rodPagina(ROUTE);
  else if(!ccPode())corpo=`<div class="card"><div class="empty">Seu perfil não tem acesso aos residentes. Peça à direção o perfil “Enfermagem e cuidados”, ou volte ao Departamento Pessoal.</div></div>`;
  else{try{corpo=CC.pag==="pla"?ccPlantao():CC.pag==="med"?ccMedDia():CC.pag==="rec"?ccReceitas():r?ccResidente(r):ccLista()}catch(e){console.error(e);corpo=`<div class="card"><div class="empty">Erro ao montar a Central de Cuidados: ${esc(e.message)}</div></div>`}}
  $("view").innerHTML=ccTopo()+corpo;
  ccBind(r);
  if(rod)rodBind(ROUTE);else if(CC.pag==="rec")xmRegBind();else if(CC.pag==="pla")ccPlaBind();
  rodDesenha();
  if(!keep)window.scrollTo(0,0);
}
function ccBind(r){
  const re=k=>ccRender(k);
  $("cctroca").onclick=()=>{try{areaSet("")}catch(e){}location.href="/"};
  document.querySelectorAll("[data-ccpag]").forEach(b=>b.onclick=()=>{CC.pag=b.dataset.ccpag;if(CC.pag==="res")CC.sel="";go("home")});
  const rb=$("ccresbtn");if(rb)rb.onclick=e=>{e.stopPropagation();ccResMenu(rb)};
  const aj=$("ccajuda");if(aj)aj.onclick=rodAjuda;
  const mf=$("ccmf");if(mf)mf.onchange=()=>{CCM.filtro=mf.value;re(true)};
  const p0=$("ccpor");if(p0)p0.onchange=()=>{MAR.por=p0.value};
  document.querySelectorAll("[data-ccent]").forEach(b=>b.onclick=()=>medEntradaAbrir(b.dataset.ccent,()=>re(true)));
  document.querySelectorAll("[data-entdel]").forEach(b=>b.onclick=()=>medEntradaApagar(b.dataset.entdel,()=>re(true)));
  document.querySelectorAll("[data-ccest]").forEach(b=>b.onclick=()=>{const[rid,mid]=b.dataset.ccest.split("|");medEstoqueAbrir(rid,mid,()=>re(true))});
  document.querySelectorAll("[data-ccm]").forEach(b=>b.onclick=()=>{const[id,ac]=b.dataset.ccm.split("|");marRegistra(id,ac)});
  const lk=$("cclock");if(lk)lk.onclick=bloquear;
  const s=$("ccsair");if(s)s.onclick=()=>HOST.sair();
  const q=$("ccq");if(q)q.oninput=()=>{CC.q=q.value;const pos=q.selectionStart;re(true);const n=$("ccq");if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}};
  const na=$("ccina");if(na)na.onchange=()=>{CC.ina=na.checked;re(true)};
  const nv=$("ccnovo");if(nv)nv.onclick=()=>resFicha(null);
  document.querySelectorAll("[data-ccfi]").forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openResidente(b.dataset.ccfi)});
  document.querySelectorAll("[data-cclk]").forEach(b=>b.onclick=()=>{const[id,k]=b.dataset.cclk.split("|");if(k==="ficha")return openResidente(id);if(k==="paisi")return paisiAbrir(id);CC.pag="res";CC.sel=id;CC.tab=k;try{audit("visu",resNomeDe(id))}catch(e){}re()});
  document.querySelectorAll("[data-ccr]").forEach(b=>b.onclick=e=>{e.preventDefault();CC.pag="res";CC.sel=b.dataset.ccr;CC.tab="med";try{audit("visu",resNomeDe(CC.sel))}catch(e){}re()});
  if(!r)return;
  $("ccvolta").onclick=()=>{CC.sel="";re()};
  document.querySelectorAll("[data-cctab]").forEach(b=>b.onclick=()=>{CC.tab=b.dataset.cctab;re(true)});
  const ev=$("ccevo");if(ev)ev.onclick=()=>ccNovaEvo(r);
  document.querySelectorAll("[data-ccn]").forEach(b=>b.onclick=()=>{const[m,k]=b.dataset.ccn.split("|");ccNovo(m,k,r.id)});
  if(CC.tab==="rot")try{xdBanho.bind()}catch(e){console.error(e)}
}
/* nesta página toda navegação vira a Central (o portão de acesso, o horário e a tela bloqueada vêm antes) */
const _goCC=go;
go=function(r,keep){
  if(estadoAcesso()!=="ok"||(typeof xoFora==="function"&&xoFora())){document.body.classList.remove("cc-on");return _goCC.apply(this,arguments)}
  ROUTE=r;ccRender(keep);
};
document.title="Central de Cuidados — Casa Hiro";
go(ROUTE,true); // o app.js já pode ter desenhado a tela antes deste arquivo carregar
/* menu "Residentes": lista, ficha cadastral, PAISI e Painel Operacional × RDC 502 */
function ccResMenu(b){
  const old=$("ccresmenu");if(old){old.remove();return}
  const it=[["lista","Lista de residentes","heart",true],["ficha","Ficha cadastral (novo residente)","user",rfPode()],["paisi","Plano de Atenção (PAISI)","sheet",true],["rdc","Painel Operacional × RDC 502","chart",rodPode("rdc")]].filter(x=>x[3]);
  const q=b.getBoundingClientRect(),m=document.createElement("div");m.id="ccresmenu";
  m.innerHTML=it.map(([k,l,i])=>`<button data-ccrm="${k}">${ic(i)}<span>${l}</span></button>`).join("");
  document.body.appendChild(m);m.style.top=Math.round(q.bottom+6)+"px";m.style.left=Math.round(Math.max(8,Math.min(q.left,window.innerWidth-m.offsetWidth-8)))+"px";
  m.querySelectorAll("[data-ccrm]").forEach(x=>x.onclick=()=>{m.remove();const k=x.dataset.ccrm;
    if(k==="lista"){CC.pag="res";CC.sel="";go("home")}
    else if(k==="ficha")resFicha(null);
    else if(k==="rdc")go("rod_rdc");
    else ccEscolheRes("Plano de Atenção (PAISI)",paisiAbrir);
  });
}
function ccEscolheRes(titulo,fn){
  const L=resAtivos().sort((a,b)=>String(resNome(a)||"").localeCompare(String(resNome(b)||""),"pt"));
  const ov=openModal(`<h3>${esc(titulo)}</h3><p class="sub">Escolha o residente.</p>${L.length?L.map(r=>`<button class="b sec" style="display:flex;width:100%;margin:4px 0;justify-content:flex-start" data-ccer="${esc(r.id)}">${r.quarto?esc(r.quarto)+" - ":""}${esc(resNome(r))}</button>`).join(""):`<div class="empty">Nenhum residente ativo.</div>`}<div style="text-align:right;margin-top:10px"><button class="b sec" id="ccercx">Fechar</button></div>`);
  ov.querySelector("#ccercx").onclick=()=>ov.remove();
  ov.querySelectorAll("[data-ccer]").forEach(b=>b.onclick=()=>{ov.remove();fn(b.dataset.ccer)});
}
document.addEventListener("click",e=>{const m=$("ccresmenu");if(m&&!e.target.closest("#ccresmenu,#ccresbtn"))m.remove()});
window.addEventListener("resize",()=>{const m=$("ccresmenu");if(m)m.remove()});
