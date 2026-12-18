/* ================= CENTRAL DE CUIDADOS (área do cuidador) =================
   Endereço próprio: /cuidados. Esta pasta (src/cuidados/) vira public/cuidados.js, que a página
   public/cuidados.html carrega depois do public/app.js (login, dados e permissões são os mesmos do sistema geral).
   As permissões continuam as do perfil (conferidas no servidor): a Central só mostra e grava o que o perfil
   já permite nas telas Residentes, Prontuário e Cuidados e rotina.
   Os dados são os mesmos dessas telas: medicação do dia (medreg), evolução (evo_AAAA), sinais vitais,
   glicemia, eliminações, refeições, líquidos, mudança de posição (config/x_m_pres) e banho (config/x_m_agenda). */
const CC={sel:"",tab:"med",q:"",banhoPara:"",pag:"res",ina:false,evoP:"8",evoDe:"",evoAte:"",relP:"sem",relDe:"",relAte:""};
const CC_PAGS=[["res","Residentes","heart"],["med","Medicamentos","pill"],["pla","Plantão","clock"],["rec","Receitas","receipt"]];
/* as partes do residente numa barra horizontal (fica presa no alto ao rolar), em vez de uma página longa */
const CC_TABS=[["med","Medicação do dia"],["est","Estoque e entradas"],["evo","Evolução"],["vit","Sinais vitais"],["rot","Rotina"],["rel","Relatório"]];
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
  .cc-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0;position:sticky;top:0;z-index:20;background:var(--bg,#f4f1e8);padding:8px 0;scrollbar-width:thin}
  .cc-tabs button{flex:1 0 auto;min-width:120px;padding:12px 4px;font-size:14px!important;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
  .cc-tabs button.on{background:var(--verde-medio);border-color:var(--verde-medio);color:#fff}
  .cc-item{border-bottom:1px solid var(--line);padding:11px 0}.cc-item:last-child{border-bottom:0}
  .cc-item .cc-l1{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.cc-hora{font-weight:700;font-size:16px;min-width:52px}
  .cc-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  body.cc-on .b{min-height:40px}
  .cc-txt{white-space:pre-wrap;margin-top:4px}
  .cc-dose{display:flex;gap:14px;align-items:center;padding:12px 14px;margin:10px 0;background:var(--card);border:1px solid var(--line);border-left:6px solid var(--verde-medio);border-radius:14px}
  .cc-dose.atr{border-left-color:#c62828;background:#fdf4f3}.cc-dose.feito{border-left-color:#a9c4ae;background:var(--bg,#f6f4ec)}
  .cc-dh{min-width:70px;text-align:center;font-size:22px;font-weight:700;color:var(--ok-tx);line-height:1.1}.cc-dh small{display:block;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;margin-top:3px;color:var(--mute)}
  .cc-dose.atr .cc-dh,.cc-dose.atr .cc-dh small{color:#c62828}
  .cc-dm{flex:1;min-width:0}.cc-dl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:2px}
  .cc-dres{background:none;border:0;padding:0;font:inherit;font-size:16px;font-weight:700;color:var(--verde-medio);cursor:pointer;text-decoration:none}.cc-dres:hover{text-decoration:underline}
  .cc-dmed{font-size:15.5px}.cc-dst{margin-top:5px;font-size:13px;font-weight:600}.cc-dst.ok{color:var(--ok-tx)}.cc-dst.nao{color:#8a1c12}
  .cc-dbt{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.cc-dbt .b{min-height:46px;padding:0 18px;font-size:14.5px}
  .cc-quem{display:inline-flex;gap:6px;align-items:center;background:var(--verde-palido);color:var(--ok-tx);border-radius:20px;padding:6px 12px;font-size:13.5px;margin:8px 0 2px}.cc-quem .i{width:15px;height:15px}
  @media (max-width:760px){.cc-dose{flex-wrap:wrap}.cc-dbt{width:100%;justify-content:stretch}.cc-dbt .b{flex:1}}
  .cc-evo-ov .modal{max-width:980px;width:96vw}.cc-evo-ov #evt{min-height:170px;font-size:16px}
  .cc-fr{margin:8px 0 4px}.cc-fr h5{margin:8px 0 4px;font-size:13px;color:var(--mute)}.cc-fr .cc-frl{display:flex;flex-wrap:wrap;gap:6px}
  .cc-fr button{border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:20px;padding:8px 12px;font:inherit;font-size:14px;cursor:pointer;min-height:40px}
  .cc-fr button.on{background:var(--verde-palido);border-color:var(--verde-medio);color:var(--ok-tx)}`;
  document.head.appendChild(st);
})();
function ccTopo(){
  const d=new Date(),plantao=d.getHours()>=7&&d.getHours()<19?"Plantão diurno":"Plantão noturno",rod=/^rod_/.test(String(ROUTE));
  return `<header class="cc-cab"><div class="cc-cab1"><img src="/logo.png" alt="Casa Hiro"><b>Central de Cuidados</b><span class="grow"></span><span class="sub">${esc(ccQuem())}${ccQuem()?" · ":""}${esc(brDate(hojeIso()))} · ${plantao}</span></div>
   <nav class="navx">${CC_PAGS.map(([k,l,i])=>k==="res"?`<button id="ccresbtn" class="${(!rod&&CC.pag===k)||ROUTE==="rod_rdc"?"on":""}">${ic(i)}<span>${l} ▾</span></button>`:`<button data-ccpag="${k}" class="${!rod&&CC.pag===k?"on":""}">${ic(i)}<span>${l}</span></button>`).join("")}<span id="ccadm"></span>
    <button id="cctroca">${ic("users")}<span>Trocar área</span></button>${RT.db?`<button id="cclock">${ic("lock")}<span>Bloquear</span></button>`:""}${window.HOST&&HOST.sair?`<button id="ccsair">${ic("power")}<span>Sair</span></button>`:""}</nav></header>`;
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
  const corpo=({med:ccMed,est:ccEstTab,evo:ccEvo,vit:ccVit,rot:ccRot,rel:ccRel}[CC.tab]||ccMed)(r);
  return `<button class="b sec sm" id="ccvolta">‹ Todos os residentes</button>
   <div class="card" style="margin-top:10px;display:flex;gap:14px;align-items:center">${ccFoto(r)}<div style="flex:1"><h2 style="margin:0">${esc(resNome(r))}</h2>
    <div class="cc-info">${[r.quarto?"Quarto "+esc(r.quarto):"",id!==""?id+" anos":"",GRAUS[r.grau]?esc(GRAUS[r.grau]):"",r.dieta?"Dieta "+esc(r.dieta):""].filter(Boolean).join(" · ")}</div>
    ${al?`<div class="cc-chip al" style="margin-top:6px">Alergias: ${esc(al)}</div>`:""}${(r.riscos||[]).length?`<div class="cc-chip av" style="margin-top:6px">Riscos: ${esc(r.riscos.join(", "))}</div>`:""}
    ${(r.cuidados||"").trim()?`<div class="cc-info" style="margin-top:6px"><b>Cuidados:</b> ${esc(r.cuidados)}</div>`:""}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="b sec sm" data-ccfi="${esc(r.id)}">${ic("clipboard")} Ficha</button><button class="b sec sm" data-cclk="${esc(r.id)}|paisi">${ic("sheet")} PAISI</button><button class="b sm" data-ccemg="${esc(r.id)}" style="background:#c62828;border-color:#c62828" title="Relatório para o pronto atendimento (PDF)">${ic("file")} Emergência</button></div></div>
   <div class="cc-tabs">${CC_TABS.map(([k,l])=>`<button class="${CC.tab===k?"on":""}" data-cctab="${k}">${l}</button>`).join("")}</div>${corpo}`;
}
/* ---------- medicação de hoje (mesmo registro da tela Cuidados e rotina: medreg) ---------- */
/* atrasada depois do tempo definido em Empresa (padrão 30 minutos) */
const ccAtrasada=(s,data)=>{if(S.medreg[s.id]||!s.h)return false;const h=hojeIso(),t=Number.isFinite(+empresa().tolAtraso)?+empresa().tolAtraso:30;return data<h||(data===h&&minDe(s.h)+t<=minDe(agoraHM()))};
function ccMed(r){
  const h=hojeIso();MAR.data=h;
  const s=marSlots(h).filter(x=>x.r.id===r.id),ed=podeEd("cuid");
  return `<div class="card"><h3 style="margin-top:0">Medicação de hoje</h3>${ccQuemAdm(ed)}
   ${s.length?s.map(x=>ccDoseLinha(x,h,ed,false)).join(""):`<div class="empty">Nenhum medicamento prescrito para hoje.</div>`}</div>`;
}
/* aba "Estoque e entradas": saldo de cada remédio e as entradas (compras e doações) */
function ccEstTab(r){return (ccEstoque(r)||`<div class="card"><div class="empty">Nenhum remédio em uso.</div></div>`)+entHtml(r.id,"data-ccent")}
/* estoque dos remédios deste residente: saldo, uso por dia e quando acaba */
function ccEstoque(r){
  const M=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso()),pode=medEstPode();if(!M.length)return "";
  return `<div class="card"><h3 style="margin-top:0">Estoque dos remédios</h3>${M.map(m=>{const n=medEstNivel(m);return `<div class="cc-item"><div class="cc-l1"><b>${esc(m.nome||"")}</b><span class="sub">${esc(medEstTxt(m))}</span>${n?`<span class="cc-chip ${n>=2?"al":"av"}">${n===3?"Acabou":n===2?"Acabando":"Comprar logo"}</span>`:""}${pode?`<button class="b sec sm" data-ccest="${esc(r.id)}|${esc(m.id)}">Ajustar</button>`:""}</div></div>`}).join("")}
   <p class="sub">Cada dose registrada como “Administrado” desconta do saldo. ${pode?"":"Para corrigir a contagem, peça à enfermagem."}</p></div>`;
}
/* quem administra é sempre quem está logado: só mostra o nome, não dá para escolher outra pessoa */
function ccQuemAdm(ed){
  return ed?`<div class="cc-quem">${ic("user")} Registrando como <b>${esc(f4Quem()||"(sem nome)")}</b></div>`:`<p class="sub">Seu perfil só consulta a medicação.</p>`;
}
/* uma dose: horário, remédio, situação e botões (comRes: mostra o residente, para a lista de todos) */
function ccDoseLinha(x,h,ed,comRes){
  const g=S.medreg[x.id],atr=!g&&ccAtrasada(x,h),st=g?MAR_ST[g.status]:null,quem=marQuem(g),al=(x.r.alergias||"").trim();
  const situacao=g?`<div class="cc-dst ${g.status==="dado"?"ok":"nao"}">${g.status==="dado"?"✓ ":""}${esc(st?st[0]:g.status)}${g.em?" às "+esc(new Date(g.em).toTimeString().slice(0,5)):""}${quem?" · "+esc(quem):""}${g.obs?" · "+esc(g.obs):""}</div>`:"";
  const botoes=!ed?"":g?`<button class="b sec" data-ccm="${esc(x.id)}|desfaz">Desfazer</button>`
    :`<button class="b" data-ccm="${esc(x.id)}|dado">Administrado</button><button class="b sec" data-ccm="${esc(x.id)}|recusado">Recusou</button><button class="b sec" data-ccm="${esc(x.id)}|indisponivel">Não disponível</button>`;
  return `<div class="cc-dose${atr?" atr":""}${g?" feito":""}">
    <div class="cc-dh">${esc(x.h||"—")}${atr?"<small>atrasada</small>":g?"<small>registrada</small>":""}</div>
    <div class="cc-dm">${comRes?`<div class="cc-dl"><button class="cc-dres" data-ccr="${esc(x.r.id)}">${esc(resNome(x.r))}</button>${x.r.quarto?`<span class="sub">Quarto ${esc(x.r.quarto)}</span>`:""}${al?`<span class="cc-chip al" style="margin:0" title="${esc(al)}">Alergia: ${esc(al)}</span>`:""}</div>`:""}
     <div class="cc-dmed"><b>${esc(x.m.nome||"")}</b> <span class="sub">${esc([x.m.dose,x.m.via].filter(Boolean).join(" · "))}</span>${x.m.controlado?` <span class="cc-chip av" style="margin:0">Controlado</span>`:""}</div>
     ${x.m.obs?`<div class="sub">${esc(x.m.obs)}</div>`:""}${situacao}</div>
    <div class="cc-dbt">${botoes}</div></div>`;
}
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
const CCM={filtro:"pend",por:""};
function ccMedDia(){
  const h=hojeIso();MAR.data=h;
  const ed=podeEd("cuid"),todas=marSlots(h),pend=todas.filter(x=>!S.medreg[x.id]),atr=todas.filter(x=>ccAtrasada(x,h));
  const L0=CCM.filtro==="atr"?atr:CCM.filtro==="pend"?pend:todas,L=CCM.por?L0.filter(x=>marQuem(S.medreg[x.id])===CCM.por):L0;
  return banner("","Medicamentos","Doses de hoje de todos os residentes, pela ordem do horário.","clipboard")+`<div class="card">
   <div class="stats"><div class="stat"><b>${todas.length-pend.length}</b><span>registradas</span></div><div class="stat ${pend.length?"warn":""}"><b>${pend.length}</b><span>a dar</span></div><div class="stat ${atr.length?"warn":""}"><b>${atr.length}</b><span>atrasadas</span></div></div>
   <div class="row" style="align-items:flex-end;margin-top:10px"><div><label>Mostrar</label><select id="ccmf">${[["pend","A dar"],["atr","Atrasadas"],["todas","Todas"]].map(([k,l])=>`<option value="${k}" ${CCM.filtro===k?"selected":""}>${l}</option>`).join("")}</select></div><div><label>Administrado por</label><select id="ccpor">${marPorOpts(todas.map(x=>S.medreg[x.id]).filter(Boolean),CCM.por)}</select></div></div>${ccQuemAdm(ed)}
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
/* ---------- aba "Relatório": como o residente esteve num período (semana, mês, toda a estadia ou período escolhido) ----------
   Junta o que já está registrado: evoluções, intercorrências e ocorrências, sinais vitais e glicemia, e a medicação
   (doses previstas × dadas, recusadas e não disponíveis). Na tela e em PDF com a logo. relResDados é testado. */
const CC_RELP=[["sem","Última semana (7 dias)"],["quinz","Últimos 15 dias"],["mes","Último mês (30 dias)"],["mesant","Mês passado (do dia 1 ao fim)"],["tudo","Toda a estadia"],["per","Escolher período"]];
function relResPeriodo(r,p,deP,ateP,hoje){
  hoje=hoje||hojeIso();const ent=r.entrada||"";let de,ate=hoje;
  if(p==="quinz")de=addDaysIso(hoje,-14);
  else if(p==="mes")de=addDaysIso(hoje,-29);
  else if(p==="mesant"){const[y,m]=hoje.split("-").map(Number),y2=m===1?y-1:y,m2=m===1?12:m-1;de=`${y2}-${String(m2).padStart(2,"0")}-01`;ate=addDaysIso(`${y}-${String(m).padStart(2,"0")}-01`,-1)}
  else if(p==="tudo")de=ent||addDaysIso(hoje,-29);
  else if(p==="per"){de=deP||addDaysIso(hoje,-6);ate=ateP||hoje}
  else de=addDaysIso(hoje,-6);
  if(ent&&de<ent)de=ent;if(ate<de)ate=de;
  return [de,ate];
}
const relEst=L=>{const v=L.map(Number).filter(Number.isFinite);if(!v.length)return null;const s=v.reduce((a,b)=>a+b,0);return {n:v.length,min:Math.min(...v),max:Math.max(...v),med:Math.round(s/v.length*10)/10}};
function relResDados(r,de,ate,hoje){
  hoje=hoje||hojeIso();
  const dentro=x=>(x.data||"")>=de&&(x.data||"")<=ate,XP=xmcfg("pres");
  const evo=evoAll().filter(e=>e.res===r.id&&dentro(e)).sort((a,b)=>((a.data||"")+(a.hora||"")).localeCompare((b.data||"")+(b.hora||"")));
  const cats={};evo.forEach(e=>{const c=e.cat||"Outros";cats[c]=(cats[c]||0)+1});
  const vit=(XP.vitais||[]).filter(v=>v.res===r.id&&dentro(v)),gl=(XP.glicemia||[]).filter(v=>v.res===r.id&&dentro(v));
  const meta=typeof xpMeta==="function"?xpMeta(r.id):{min:70,max:180};
  const alertas=typeof xpVitaisFlags==="function"?vit.map(v=>({v,f:xpVitaisFlags(v)})).filter(x=>x.f.length):[];
  const ocor=(typeof xs==="function"?xs("ocor2"):[]).filter(o=>o.res===r.id&&dentro(o)).sort((a,b)=>((a.data||"")+(a.hora||"")).localeCompare((b.data||"")+(b.hora||"")));
  // medicação: cada dose prevista em cada dia do período (até hoje), com o que foi registrado
  const meds={},fimMed=ate<hoje?ate:hoje;let d=de,dias=0;
  while(d<=fimMed&&dias<400){
    marSlots(d).filter(s=>s.r.id===r.id&&s.h).forEach(s=>{
      const k=s.m.id,o=meds[k]=meds[k]||{nome:[s.m.nome,s.m.dose].filter(Boolean).join(" - "),prev:0,dado:0,recusado:0,indisponivel:0,sem:0},g=S.medreg&&S.medreg[s.id];
      o.prev++;if(g&&o[g.status]!=null)o[g.status]++;else o.sem++;
    });
    d=addDaysIso(d,1);dias++;
  }
  const M=Object.values(meds),tot=M.reduce((a,m)=>({prev:a.prev+m.prev,dado:a.dado+m.dado,recusado:a.recusado+m.recusado,indisponivel:a.indisponivel+m.indisponivel,sem:a.sem+m.sem}),{prev:0,dado:0,recusado:0,indisponivel:0,sem:0});
  return {de,ate,dias:Math.round((new Date(ate+"T12:00")-new Date(de+"T12:00"))/864e5)+1,
    evo,cats,interc:evo.filter(e=>e.interc),ocor,
    vitais:{n:vit.length,pas:relEst(vit.map(v=>v.pas).filter(x=>x!=null&&x!=="")),pad:relEst(vit.map(v=>v.pad).filter(x=>x!=null&&x!=="")),fc:relEst(vit.map(v=>v.fc).filter(x=>x!=null&&x!=="")),
      fr:relEst(vit.map(v=>v.fr).filter(x=>x!=null&&x!=="")),temp:relEst(vit.map(v=>v.temp).filter(x=>x!=null&&x!=="")),spo2:relEst(vit.map(v=>v.spo2).filter(x=>x!=null&&x!==""))},
    alertas,glic:relEst(gl.map(g=>g.v)),glicFora:gl.filter(g=>+g.v<meta.min||+g.v>meta.max).length,meta,
    meds:M,tot,adesao:tot.prev?Math.round(tot.dado/tot.prev*100):null};
}
const relNum=v=>v==null?"—":String(v).replace(".",",");
const relLinhaEst=(l,e,u)=>e?[l,relNum(e.min)+u,relNum(e.med)+u,relNum(e.max)+u,String(e.n)]:[l,"—","—","—","0"];
function relResTabelas(D){
  const V=D.vitais;
  return {
    vit:[relLinhaEst("PA sistólica",V.pas," mmHg"),relLinhaEst("PA diastólica",V.pad," mmHg"),relLinhaEst("Freq. cardíaca",V.fc," bpm"),relLinhaEst("Freq. respiratória",V.fr," irpm"),relLinhaEst("Temperatura",V.temp," °C"),relLinhaEst("Saturação O2",V.spo2,"%"),relLinhaEst("Glicemia",D.glic," mg/dL")],
    med:D.meds.map(m=>[m.nome,String(m.prev),String(m.dado),String(m.recusado),String(m.indisponivel),String(m.sem),m.prev?Math.round(m.dado/m.prev*100)+"%":"—"])
  };
}
function ccRel(r){
  const [de,ate]=relResPeriodo(r,CC.relP,CC.relDe,CC.relAte),D=relResDados(r,de,ate),T=relResTabelas(D);
  const tab=(h,L,cls)=>`<div class="wrap"><table${cls?` class="${cls}"`:""}><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${L.map(l=>`<tr>${l.map((c,i)=>`<td${i?' style="text-align:center"':""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const evoL=D.evo.slice().reverse();
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:8px;flex-wrap:wrap">
    <div class="row" style="align-items:flex-end;margin:0"><div><label>Período</label><select id="ccrelp">${CC_RELP.map(([k,l])=>`<option value="${k}" ${CC.relP===k?"selected":""}>${l}</option>`).join("")}</select></div>
     ${CC.relP==="per"?`<div><label>De</label><input type="date" id="ccrelde" value="${esc(de)}"></div><div><label>Até</label><input type="date" id="ccrelate" value="${esc(ate)}"></div>`:""}</div>
    <button class="b" id="ccrelpdf">${ic("file")} Baixar PDF</button></div>
   <p class="sub" style="margin:8px 0 0">De ${esc(brDate(de))} a ${esc(brDate(ate))} (${D.dias} dia${D.dias>1?"s":""})${r.entrada?` · na Casa Hiro desde ${esc(brDate(r.entrada))}`:""}</p>
   <div class="stats" style="margin-top:10px"><div class="stat"><b>${D.evo.length}</b><span>evoluções</span></div><div class="stat ${D.interc.length?"bad":""}"><b>${D.interc.length}</b><span>intercorrências</span></div>
    <div class="stat ${D.ocor.length?"warn":""}"><b>${D.ocor.length}</b><span>ocorrências</span></div><div class="stat"><b>${D.adesao==null?"—":D.adesao+"%"}</b><span>doses dadas</span></div><div class="stat ${D.alertas.length?"warn":""}"><b>${D.alertas.length}</b><span>sinais vitais fora da faixa</span></div></div></div>
  <div class="card"><h3 style="margin-top:0">Medicação no período</h3>${D.meds.length?tab(["Medicamento","Previstas","Dadas","Recusou","Não disponível","Sem registro","% dadas"],T.med):`<div class="empty">Nenhuma dose com horário no período.</div>`}</div>
  <div class="card"><h3 style="margin-top:0">Sinais vitais e glicemia</h3><p class="sub" style="margin:0 0 6px">${D.vitais.n} aferição(ões) de sinais vitais; glicemia fora da meta (${D.meta.min} a ${D.meta.max} mg/dL): ${D.glicFora}.</p>${tab(["Medida","Mínimo","Média","Máximo","Medições"],T.vit)}
   ${D.alertas.length?`<h4 style="margin:12px 0 4px">Fora da faixa</h4>`+D.alertas.slice(-15).reverse().map(x=>`<div class="cc-item"><b>${esc(brDate(x.v.data))} ${esc(x.v.hora||"")}</b> <span class="cc-chip al">${esc(x.f.join(" · "))}</span></div>`).join(""):""}</div>
  <div class="card"><h3 style="margin-top:0">Intercorrências e ocorrências</h3>${D.interc.length||D.ocor.length?
   D.ocor.map(o=>`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(o.data))} ${esc(o.hora||"")}</b><span class="cc-chip al">${esc(o.tipo||"Ocorrência")}${o.grav?" · "+esc(o.grav):""}</span></div><div class="cc-txt">${esc(o.desc||"")}${o.conduta?"\nConduta: "+esc(o.conduta):""}</div></div>`).join("")+
   D.interc.map(e=>`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(e.data))} ${esc(e.hora||"")}</b><span class="cc-chip al">Intercorrência na evolução</span><span class="sub">${esc(e.prof||"")}</span></div><div class="cc-txt">${esc(e.texto||"")}</div></div>`).join(""):`<div class="empty">Nenhuma no período.</div>`}</div>
  <div class="card"><h3 style="margin-top:0">Evoluções do período</h3><p class="sub" style="margin:0 0 6px">${Object.entries(D.cats).map(([c,n])=>esc(c)+": "+n).join(" · ")||"Nenhuma."}</p>
   ${evoL.length?`<details><summary class="b sec" style="display:inline-flex;cursor:pointer;list-style:none">Ver as ${evoL.length} evoluções</summary>`:""}${evoL.slice(0,60).map(e=>`<div class="cc-item"><div class="cc-l1"><b>${esc(brDate(e.data))} ${esc(e.hora||"")}</b><span class="sub">${esc(e.cat||"")}${e.prof?" · "+esc(e.prof):""}</span></div><div class="cc-txt">${esc(e.texto||"")}</div></div>`).join("")}
   ${evoL.length>60?`<p class="sub">Mostrando as 60 mais recentes. O PDF traz todas as ${evoL.length}.</p>`:""}${evoL.length?"</details>":""}</div>`;
}
function ccRelBind(r){
  const p=$("ccrelp");if(p)p.onchange=()=>{CC.relP=p.value;ccRender(true)};
  const d=$("ccrelde"),a=$("ccrelate");
  if(d)d.onchange=()=>{if(d.value){CC.relDe=d.value;ccRender(true)}};
  if(a)a.onchange=()=>{if(a.value){CC.relAte=a.value;ccRender(true)}};
  const b=$("ccrelpdf");if(b&&r)b.onclick=()=>relResBaixar(r);
}
async function relResBaixar(r){
  try{
    if(typeof window.jspdf==="undefined"||!window.jspdf.jsPDF||!window.jspdf.jsPDF.API.autoTable)throw new Error("A biblioteca de PDF não carregou. Recarregue a página e tente de novo.");
    const [de,ate]=relResPeriodo(r,CC.relP,CC.relDe,CC.relAte),D=relResDados(r,de,ate),TB=relResTabelas(D),e=empresa(),T=emgTxt;
    const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:"portrait",unit:"pt",format:"a4",compress:true}),W=595.28,M=32,VERDE=[30,90,50],VERM=[198,40,40];
    const agora=new Date(),emitido=agora.toLocaleDateString("pt-BR")+" "+agora.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
    const f=(st,sz,cor)=>{doc.setFont("helvetica",st);doc.setFontSize(sz);doc.setTextColor(...(cor||[20,20,20]))};
    let lx=M;try{const lg=await logosMarca();doc.addImage(lg.verde,"PNG",M,M-6,36,50,"logoRel","FAST");lx=M+44}catch(err){console.warn("logotipo fora do PDF",err)}
    f("bold",10.5);doc.text(doc.splitTextToSize(T(e.razao),230),lx,M+8);f("normal",8,[70,70,70]);doc.text(doc.splitTextToSize(T(e.endereco||""),230),lx,M+32);
    f("bold",13,VERDE);doc.text("RELATÓRIO DO RESIDENTE",W-M,M+10,{align:"right"});
    f("normal",8.5,[60,60,60]);doc.text(T(`${r.nome||resNome(r)}${r.quarto?" · Quarto "+r.quarto:""}`),W-M,M+24,{align:"right"});
    doc.text(T(`Período: ${brDate(de)} a ${brDate(ate)} (${D.dias} dia${D.dias>1?"s":""})`),W-M,M+36,{align:"right"});
    doc.setDrawColor(...VERDE);doc.setLineWidth(1.2);doc.line(M,M+52,W-M,M+52);
    const base={theme:"grid",rowPageBreak:"avoid",styles:{font:"helvetica",fontSize:8,cellPadding:2.4,lineColor:[150,150,150],lineWidth:.5,textColor:[20,20,20],overflow:"linebreak"},headStyles:{fillColor:[235,240,236],textColor:[20,20,20],fontStyle:"bold"},margin:{left:M,right:M,top:40,bottom:40}};
    const tab=o=>{doc.autoTable({...base,...o,styles:{...base.styles,...(o.styles||{})},headStyles:{...base.headStyles,...(o.headStyles||{})}});return doc.lastAutoTable.finalY};
    const tit=(y,t,cor)=>tab({startY:y,head:[[T(t)]],body:[],headStyles:{fillColor:cor||VERDE,textColor:[255,255,255],halign:"center",fontSize:8.5}});
    let y=tit(M+62,"RESUMO DO PERÍODO");
    y=tab({startY:y,head:[["Evoluções","Intercorrências","Ocorrências","Doses dadas","Sinais vitais fora da faixa","Glicemias fora da meta"]],
      body:[[String(D.evo.length),String(D.interc.length),String(D.ocor.length),D.adesao==null?"-":`${D.adesao}% (${D.tot.dado} de ${D.tot.prev})`,String(D.alertas.length),String(D.glicFora)]],styles:{halign:"center"}});
    y=tit(y+8,"MEDICAÇÃO NO PERÍODO");
    y=tab({startY:y,head:[["Medicamento","Previstas","Dadas","Recusou","Não disp.","Sem registro","% dadas"]],body:TB.med.length?TB.med.map(l=>l.map(T)):[["Nenhuma dose com horário no período.","","","","","",""]],columnStyles:{0:{cellWidth:180}},styles:{halign:"center"},didParseCell:h=>{if(h.column.index===0)h.cell.styles.halign="left"}});
    y=tit(y+8,"SINAIS VITAIS E GLICEMIA");
    y=tab({startY:y,head:[["Medida","Mínimo","Média","Máximo","Medições"]],body:TB.vit.map(l=>l.map(T)),styles:{halign:"center"},didParseCell:h=>{if(h.column.index===0)h.cell.styles.halign="left"}});
    if(D.alertas.length)y=tab({startY:y,head:[["Fora da faixa (data)","Alerta"]],body:D.alertas.map(x=>[T(brDate(x.v.data)+" "+(x.v.hora||"")),T(x.f.join(" · "))]),bodyStyles:{textColor:VERM},columnStyles:{0:{cellWidth:120}}});
    y=tit(y+8,"INTERCORRÊNCIAS E OCORRÊNCIAS",VERM);
    const io=[...D.ocor.map(o=>[T(brDate(o.data)+" "+(o.hora||"")),T((o.tipo||"Ocorrência")+(o.grav?" ("+o.grav+")":"")),T((o.desc||"")+(o.conduta?" Conduta: "+o.conduta:""))]),...D.interc.map(x=>[T(brDate(x.data)+" "+(x.hora||"")),"Intercorrência na evolução",T(x.texto||"")])];
    y=tab({startY:y,head:[["Data","Tipo","O que aconteceu"]],body:io.length?io:[["Nenhuma no período.","",""]],columnStyles:{0:{cellWidth:80},1:{cellWidth:110}}});
    y=tit(y+8,"EVOLUÇÕES DO PERÍODO");
    tab({startY:y,head:[["Data","Categoria / profissional","Registro"]],body:D.evo.length?D.evo.map(x=>[T(brDate(x.data)+" "+(x.hora||"")),T([x.cat,x.prof].filter(Boolean).join(" - ")),T(x.texto||"")]):[["Nenhuma evolução no período.","",""]],columnStyles:{0:{cellWidth:70},1:{cellWidth:100}}});
    const n=doc.getNumberOfPages();
    for(let i=1;i<=n;i++){doc.setPage(i);f("normal",7,[110,110,110]);
      doc.text(T(`Hiro360 - ${e.razao} - emitido em ${emitido}${f4Quem()?" por "+f4Quem():""}. Contém dados de saúde (LGPD).`),M,842-22,{maxWidth:W-2*M-60});doc.text(`Página ${i} de ${n}`,W-M,842-22,{align:"right"})}
    const blob=new Blob([doc.output("arraybuffer")],{type:"application/pdf"});
    try{audit("visu","Relatório do residente: "+resNome(r)+" ("+de+" a "+ate+")")}catch(x){}
    await saveFile(`relatorio_${typeof fpdfSlug==="function"?fpdfSlug(r.nome||resNome(r)):"residente"}_${de}_a_${ate}.pdf`,blob);
  }catch(err){console.error(err);toast("Não foi possível gerar o relatório: "+(err&&err.message?err.message:err),true)}
}
/* ---------- ajuda da Central e atalhos de teclado ----------
   Quase sempre a Central é usada num tablet: a ajuda explica a tela atual em toques, sem atalhos de teclado.
   Os atalhos do sistema geral (Alt+letra, Ctrl+K) levariam para fora da Central; aqui eles não fazem nada.
   Para sair, a pessoa usa "Trocar área" no alto da tela. */
const CC_AJUDA={
  res:["Residentes","Toque no nome do residente para abrir as abas Medicação, Evolução, Sinais vitais e Rotina. Os atalhos ao lado de cada nome abrem direto a parte que você precisa. No menu “Residentes ▾” ficam a lista, a ficha cadastral (novo residente), o Plano de Atenção (PAISI) e o Painel Operacional."],
  med:["Medicamentos","Mostra a medicação do dia de todos os residentes, na ordem dos horários. A cada dose, toque em “Administrado”, “Recusou” ou “Não disponível”. Errou? Toque em “Desfazer”. Os remédios que estão acabando aparecem em destaque."],
  pla:["Plantão","Resumo do plantão: doses dadas, recusadas ou em falta, evoluções e sinais vitais do turno. Use “Deixar recado” para avisar a próxima equipe e as setas para ver outros plantões."],
  rec:["Receitas","Receitas médicas dos residentes, com a data de emissão e a validade. Toque em “Nova receita” para guardar uma receita e escolha o residente para filtrar a lista."]
};
function ccAjuda(){
  if(document.querySelector(".ov"))return;
  const rod=/^rod_/.test(String(ROUTE)),A=rod?["Esta tela","Use os botões no alto para voltar às telas da Central."]:(CC_AJUDA[CC.sel?"res":CC.pag]||CC_AJUDA.res);
  const ov=openModal(`<h3>${esc(A[0])}</h3><p style="font-size:15px;line-height:1.5">${esc(A[1])}</p>
   <p class="sub" style="font-size:14px;line-height:1.5">Os botões no alto da tela levam às partes da Central: <b>Residentes</b>, <b>Medicamentos</b>, <b>Plantão</b> e <b>Receitas</b>. Para ir a outra área do sistema, toque em <b>Trocar área</b>. Ao terminar, toque em <b>Bloquear</b> ou <b>Sair</b>.</p>
   <div style="text-align:right;margin-top:12px"><button class="b" id="ccajx" style="min-width:120px">Fechar</button></div>`);
  ov.querySelector("#ccajx").onclick=()=>ov.remove();
}
/* bloqueia os atalhos do sistema geral antes que eles rodem (fase de captura) */
document.addEventListener("keydown",e=>{
  if(!document.body.classList.contains("cc-on"))return;
  const k=String(e.key||"").toLowerCase(),tag=(document.activeElement||{}).tagName||"";
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[a-z]$/.test(k)){e.preventDefault();e.stopImmediatePropagation();return}
  if((e.ctrlKey||e.metaKey)&&k==="k"){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.key==="?"&&!/INPUT|TEXTAREA|SELECT/.test(tag)){e.preventDefault();e.stopImmediatePropagation();ccAjuda()}
},true);
/* o "Ajuda" do menu de rodapé e o botão "?" flutuante do sistema geral também abrem a ajuda da Central */
if(typeof rodAjuda==="function"){const _rodAjCC=rodAjuda;rodAjuda=function(){if(document.body.classList.contains("cc-on"))return ccAjuda();return _rodAjCC.apply(this,arguments)}}
(function(){const st=document.createElement("style");st.textContent="body.cc-on #xqajuda{display:none!important}";document.head.appendChild(st)})();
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
  const aj=$("ccajuda");if(aj)aj.onclick=ccAjuda;
  const mf=$("ccmf");if(mf)mf.onchange=()=>{CCM.filtro=mf.value;re(true)};
  const p0=$("ccpor");if(p0)p0.onchange=()=>{CCM.por=p0.value;if(CCM.por&&CCM.filtro!=="todas")CCM.filtro="todas";re(true)};
  document.querySelectorAll("[data-ccent]").forEach(b=>b.onclick=()=>medEntradaAbrir(b.dataset.ccent,()=>re(true)));
  document.querySelectorAll("[data-entdel]").forEach(b=>b.onclick=()=>medEntradaApagar(b.dataset.entdel,()=>re(true)));
  document.querySelectorAll("[data-ccest]").forEach(b=>b.onclick=()=>{const[rid,mid]=b.dataset.ccest.split("|");medEstoqueAbrir(rid,mid,()=>re(true))});
  document.querySelectorAll("[data-ccm]").forEach(b=>b.onclick=()=>{const[id,ac]=b.dataset.ccm.split("|");marRegistra(id,ac)});
  document.querySelectorAll("[data-ccemg]").forEach(b=>b.onclick=()=>emgBaixar(b.dataset.ccemg));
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
  document.querySelectorAll("[data-cctab]").forEach(b=>b.onclick=()=>{CC.tab=b.dataset.cctab;re(true);const t=document.querySelector(".cc-tabs");if(t&&t.getBoundingClientRect().top<0)t.scrollIntoView({block:"start"})});
  if(CC.tab==="evo")ccEvoBind();
  if(CC.tab==="rel")ccRelBind(r);
  const ev=$("ccevo");if(ev)ev.onclick=()=>ccNovaEvo(r);
  document.querySelectorAll("[data-ccn]").forEach(b=>b.onclick=()=>{const[m,k]=b.dataset.ccn.split("|");ccNovo(m,k,r.id)});
  if(CC.tab==="rot")try{xdBanho.bind()}catch(e){console.error(e)}
}
/* nesta página toda navegação vira a Central (o portão de acesso, o horário e a tela bloqueada vêm antes) */
const _goCC=go;
go=function(r,keep){
  if(estadoAcesso()!=="ok"||(typeof xoFora==="function"&&xoFora())){document.body.classList.remove("cc-on");return _goCC.apply(this,arguments)}
  ROUTE=/^rod_/.test(String(r))?r:"home";ccRender(keep); // telas do sistema geral (ponto, estoque…) não abrem dentro da Central

};
document.title="Central de Cuidados — Casa Hiro";
go(ROUTE,true); // o app.js já pode ter desenhado a tela antes deste arquivo carregar
/* menu "Residentes": lista, ficha cadastral, PAISI e Painel Operacional × RDC 502 */
function ccResMenu(b){
  const old=$("ccresmenu");if(old){old.remove();return}
  const it=[["lista","Lista de residentes","heart",true],["ficha","Ficha cadastral (novo residente)","user",rfPode()],["paisi","Plano de Atenção (PAISI)","sheet",true],["emg","Relatório de emergência (PDF)","file",true],["rdc","Painel Operacional × RDC 502","chart",rodPode("rdc")]].filter(x=>x[3]);
  const q=b.getBoundingClientRect(),m=document.createElement("div");m.id="ccresmenu";
  m.innerHTML=it.map(([k,l,i])=>`<button data-ccrm="${k}">${ic(i)}<span>${l}</span></button>`).join("");
  document.body.appendChild(m);m.style.top=Math.round(q.bottom+6)+"px";m.style.left=Math.round(Math.max(8,Math.min(q.left,window.innerWidth-m.offsetWidth-8)))+"px";
  m.querySelectorAll("[data-ccrm]").forEach(x=>x.onclick=()=>{m.remove();const k=x.dataset.ccrm;
    if(k==="lista"){CC.pag="res";CC.sel="";go("home")}
    else if(k==="ficha")resFicha(null);
    else if(k==="rdc")go("rod_rdc");
    else if(k==="emg")ccEscolheRes("Relatório de emergência",emgBaixar);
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
