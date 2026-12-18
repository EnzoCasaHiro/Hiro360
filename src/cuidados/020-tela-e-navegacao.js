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
