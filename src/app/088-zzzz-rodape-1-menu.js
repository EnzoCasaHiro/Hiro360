/* ================= BARRA DE ADMINISTRAÇÃO NO TOPO (Departamento Pessoal e Central de Cuidados) =================
   Barra fixa no topo com o menu de administração (os arquivos ainda se chamam "rodape"): Usuários, Cargos, Escala de Trabalho, Diário de Usuários,
   Empresa, Certificado Digital e Painel Operacional × RDC 502. Cada item só aparece para quem o perfil permite;
   o servidor continua conferindo cada leitura e gravação.
   As páginas do rodapé usam rotas "rod_<item>". Escala e Diário abrem as telas do Departamento Pessoal
   (na Central, vão para /?ir=<item>). As páginas ficam em 088-zzzz-rodape-2.., 3.. e 4... */
const ROD={aberto:false};
const ROD_ITENS=[
  ["usuarios","Usuários","users",()=>ACC.gestor||!RT.db],
  ["cargos","Cargos","user",()=>["res","pres","cuid"].some(podeVer)||ACC.gestor],
  ["escala","Escala de Trabalho","cal",()=>podeVer("turnos")],
  ["diario","Diário de Usuários","agenda",()=>ACC.gestor||!RT.db],
  ["empresa","Empresa","home",()=>podeVer("contador")||ACC.gestor||!RT.db],
  ["certificado","Certificado Digital","shield",()=>podeVer("docs")],
  ["rdc","Painel Operacional × RDC 502","chart",()=>["res","cuid","turnos"].some(podeVer)]];
const rodNaCentral=()=>typeof ccRender==="function";
const rodItem=k=>ROD_ITENS.find(x=>x[0]===k);
const rodPode=k=>{const i=rodItem(k);return !!(i&&i[3]())};
/* telas do Departamento Pessoal abertas pelo rodapé */
const ROD_DP={escala:()=>go("turnos"),diario:()=>{ACS.tab="log";go("acesso")}};
function rodAbrir(k){
  ROD.aberto=false;rodDesenha();
  if(!ACC.gestor||!rodPode(k))return toast("Seu perfil não tem acesso a esta parte.",true);
  if(ROD_DP[k]){if(rodNaCentral()){location.href="/?ir="+k;return}return ROD_DP[k]()}
  go("rod_"+k);
}
(function(){
  const st=document.createElement("style");
  st.textContent=`nav.navx{display:flex;flex-direction:row;gap:2px;align-items:stretch;flex:none;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;min-height:0;scrollbar-width:none}nav.navx::-webkit-scrollbar{display:none}
  nav.navx>button,nav.navx>span>button{display:flex;flex-direction:row;flex:0 0 auto;width:auto;min-width:0;gap:7px;align-items:center;white-space:nowrap;background:none;border:0;border-bottom:2px solid transparent;border-radius:0;box-shadow:none;padding:11px 12px;color:var(--ink);font:inherit;font-size:14px;text-align:left;cursor:pointer;min-height:0}
  nav.navx>button:hover,nav.navx>span>button:hover{background:none;color:var(--verde-medio)}
  nav.navx>button.on,nav.navx>span>button.on{background:none;box-shadow:none;color:var(--verde-medio);border-bottom-color:var(--verde-medio)}
  .navx .i{width:18px;height:18px;color:var(--verde-medio)}
  #rodape{position:fixed;left:248px;right:0;top:0;z-index:25;display:none;align-items:center;gap:10px;padding:2px 18px;background:var(--card);border-bottom:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.05);font-size:13px}
  body.rod-on #rodape{display:flex}body.rod-on main{padding-top:72px}
  #rodape .grow{flex:1;min-width:0;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rodape .grow b{color:var(--ink)}
  #ccadm{display:flex}
  #rodmenu{position:fixed;z-index:40;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:6px;min-width:270px}
  #rodmenu button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;background:none;color:var(--ink);font:inherit;font-size:14px;padding:10px 12px;border-radius:8px;cursor:pointer;min-height:0}
  #rodmenu button:hover,#rodmenu button.on{background:var(--verde-palido);color:var(--ok-tx)}#rodmenu .i{width:18px;height:18px;color:var(--verde-medio)}
  @media(max-width:860px){#rodape{left:0}#rodape .grow{display:none}}
  @media print{#rodape{display:none!important}}`;
  document.head.appendChild(st);
})();
/* botão "Administração" (abre o menu) no estilo da barra de navegação */
/* só quem tem o perfil de administração do sistema vê a aba (o Painel RDC continua no menu "Residentes" da Central) */
const rodBotao=()=>{const it=ACC.gestor?ROD_ITENS.filter(x=>x[3]()):[];return it.length?`<button id="rodbtn" class="${(/^rod_/.test(String(ROUTE))&&!(rodNaCentral()&&ROUTE==="rod_rdc"))||ROD.aberto?"on":""}">${ic("key")}<span>Administração ${ROD.aberto?"▴":"▾"}</span></button>`:""};
/* no Departamento Pessoal: barra fixa no topo; na Central: o botão entra na barra de navegação dela (#ccadm) */
function rodDesenha(){
  let f=$("rodape");const ml=$("rodmenu");if(ml)ml.remove();
  const ok=estadoAcesso()==="ok"&&!document.body.classList.contains("cc-esc")&&!document.body.classList.contains("gated"),naC=rodNaCentral();
  document.body.classList.toggle("rod-on",ok&&!naC);
  if(!f){f=document.createElement("div");f.id="rodape";document.body.appendChild(f)}
  if(!ok||naC)f.innerHTML="";
  const alvo=naC?$("ccadm"):f;if(!ok||!alvo)return;
  const p=perfilAtual(),me=ACC.me||{},atual=String(ROUTE||"").replace(/^rod_/,""),it=ROD_ITENS.filter(x=>x[3]());
  if(naC)alvo.innerHTML=rodBotao();
  else{f.innerHTML=`<div class="grow">Casa Hiro · <b></b> · <span></span></div><nav class="navx">${rodBotao()}<button id="rodajuda">${ic("help")}<span>Ajuda</span></button>${window.HOST&&HOST.sair?`<button id="rodsair">${ic("power")}<span>Sair</span></button>`:""}</nav>`;
    f.querySelector("b").textContent=me.name||"Você";f.querySelector(".grow span").textContent="Departamento Pessoal"+(ACC.gestor?" · Administração":p&&p.nome?" · "+p.nome:"");
    const aj=$("rodajuda");if(aj)aj.onclick=rodAjuda;const sa=$("rodsair");if(sa)sa.onclick=()=>HOST.sair()}
  const b=$("rodbtn");if(!b)return;
  b.onclick=e=>{e.stopPropagation();ROD.aberto=!ROD.aberto;rodDesenha()};
  if(ROD.aberto&&it.length){
    const q=b.getBoundingClientRect(),m=document.createElement("div");m.id="rodmenu";
    m.innerHTML=it.map(([k,l,i])=>`<button data-rod="${k}" class="${atual===k?"on":""}">${ic(i)}<span>${esc(l)}</span></button>`).join("");
    document.body.appendChild(m);m.style.top=Math.round(q.bottom+6)+"px";m.style.left=Math.round(Math.max(8,Math.min(q.left,window.innerWidth-m.offsetWidth-8)))+"px";
    m.querySelectorAll("[data-rod]").forEach(x=>x.onclick=()=>rodAbrir(x.dataset.rod));
  }
}
/* Ajuda: abre a ajuda que já existe no sistema (botão "?") */
function rodAjuda(){const a=$("xqajuda");if(a)a.click();else toast("A ajuda não está disponível nesta tela.",true)}
document.addEventListener("click",e=>{if(ROD.aberto&&!e.target.closest("#rodmenu,#rodbtn")){ROD.aberto=false;rodDesenha()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ROD.aberto){ROD.aberto=false;rodDesenha()}});
window.addEventListener("resize",()=>{if(ROD.aberto){ROD.aberto=false;rodDesenha()}});
/* gravar: a tela segue a mesma regra do servidor para os documentos config/x_m_<tela>. Sem isto, nas páginas
   do menu de administração (rotas rod_) e na Central a tela conferia a "tela aberta" e barrava o que o servidor permite. */
const ESC_RES=["res","pres","cuid","admres"],ESC_XM={ponto:["ponto"],turnos:["turnos","ponto"],pres:ESC_RES,res:ESC_RES,cuid:ESC_RES,estoque:["estoque","nf","res","fin2"],nf:["nf","fin"],contab:["contab","fin"],contador:["contador","gp"]};
const _escRod=escritaOk;
escritaOk=function(col,id){
  const ok=_escRod(col,id);if(ok||!RT.db||estadoAcesso()!=="ok")return ok;
  const m=col==="config"&&/^x_m_([a-z0-9]+)$/.exec(id||"");if(!m||m[1]==="home")return ok;
  if(m[1]==="acesso")return !!ACC.gestor;
  return (ESC_XM[m[1]]||(MODS.includes(m[1])?[m[1]]:[])).some(podeEd);
};
/* página do rodapé: cabeçalho, conteúdo e eventos (a Central chama o mesmo) */
const ROD_PG={};
function rodPagina(r){
  const k=r.replace(/^rod_/,""),it=rodItem(k),P=ROD_PG[k];
  if(!it||!P)return `<div class="card"><div class="empty">Página não encontrada.</div></div>`;
  if(!it[3]())return `<div class="card"><div class="empty">Seu perfil não tem acesso a esta parte.</div></div>`;
  try{return banner("",esc(it[1]),P.sub||"",it[2])+P.html()}catch(e){console.error(e);return `<div class="card"><div class="empty">Erro ao montar esta página: ${esc(e.message)}</div></div>`}
}
function rodBind(r){const k=r.replace(/^rod_/,""),P=ROD_PG[k];if(P&&rodPode(k))try{P.bind&&P.bind()}catch(e){console.error(e)}}
/* ?ir=escala|diario vindo da Central: entra no Departamento Pessoal já na tela pedida */
const ROD_IR=(()=>{try{const v=new URLSearchParams(location.search).get("ir");return ROD_DP[v]?v:""}catch(e){return""}})();
let _rodIrFeito=false;
const _goRod=go;
go=function(r,keep){
  const liberado=estadoAcesso()==="ok"&&!(typeof xoFora==="function"&&xoFora());
  if(liberado&&ROD_IR&&!_rodIrFeito&&!rodNaCentral()){_rodIrFeito=true;try{history.replaceState(null,"","/")}catch(e){}areaSet("dp");if(rodPode(ROD_IR)){ROD_DP[ROD_IR]();return}}
  if(liberado&&/^rod_/.test(r)&&!rodNaCentral()&&areaAtual()){
    document.body.classList.remove("cc-esc","gated");ROUTE=r;
    $("nav").querySelectorAll("button").forEach(b=>b.classList.remove("on"));
    $("view").innerHTML=rodPagina(r);rodBind(r);rodDesenha();
    if(!keep)window.scrollTo(0,0);return;
  }
  const out=_goRod.apply(this,arguments);rodDesenha();return out;
};
