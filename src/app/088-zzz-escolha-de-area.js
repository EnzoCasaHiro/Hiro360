/* ================= ESCOLHA DA ÁREA (depois do login) =================
   Ao entrar, a pessoa escolhe: Departamento Pessoal (este sistema) ou Central de Cuidados, que é um
   endereço à parte (/cuidados, código em src/cuidados/). A escolha do Departamento Pessoal vale só para
   esta aba do navegador. As permissões continuam as do perfil, conferidas no servidor. */
const AREA={area:""};
const areaChave=()=>"hiro_area|"+(ACC.uid||"");
const areaAtual=()=>{try{return sessionStorage.getItem(areaChave())||AREA.area}catch(e){return AREA.area}};
const areaSet=a=>{AREA.area=a;try{a?sessionStorage.setItem(areaChave(),a):sessionStorage.removeItem(areaChave())}catch(e){}};
const areaIrCentral=()=>{location.href="/cuidados"};
(function(){
  const st=document.createElement("style");
  st.textContent=`body.cc-esc aside,body.cc-esc #xzbar{display:none!important}
  body.cc-esc main{max-width:880px;padding:12px 12px 70px}
  .cc-escolha{max-width:520px;margin:6vh auto 0;text-align:center}
  .cc-escolha img{max-width:150px;margin-bottom:8px}
  .cc-op{display:flex;gap:16px;align-items:center;width:100%;text-align:left;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:20px;margin:12px 0;cursor:pointer;color:var(--ink);font:inherit}
  .cc-op:hover,.cc-op:focus{border-color:var(--verde-medio);outline:none}
  .cc-op .i{width:38px;height:38px;flex:none;color:var(--verde-medio)}
  .cc-op b{display:block;font-size:18px;margin-bottom:3px}.cc-op span{color:var(--mute);font-size:13.5px}`;
  document.head.appendChild(st);
})();
function areaEscolha(){
  document.body.classList.remove("gated");document.body.classList.add("cc-esc");
  const logo=(document.querySelector("aside .logo")||{}).src||"",nome=(ACC.me&&ACC.me.name)||"";
  $("view").innerHTML=`<div class="cc-escolha">${logo?`<img src="${logo}" alt="Casa Hiro">`:""}<h1>${nome?"Olá, "+esc(nome.split(" ")[0]):"Olá"}</h1><p class="sub">Onde você quer entrar?</p>
   <button class="cc-op" data-cca="dp">${ic("users")}<div><b>Departamento Pessoal</b><span>Integrantes, ponto, escalas, folha e as demais telas do Hiro360.</span></div></button>
   <button class="cc-op" data-cca="cuidados">${ic("heart")}<div><b>Central de Cuidados</b><span>Residentes do plantão: medicação, evolução, sinais vitais e rotina.</span></div></button>
   ${window.HOST&&HOST.sair?`<button class="b sec sm" id="areasair" style="margin-top:10px">Sair</button>`:""}</div>`;
  document.querySelectorAll("[data-cca]").forEach(b=>b.onclick=()=>{audit("area",b.dataset.cca);if(b.dataset.cca==="cuidados")return areaIrCentral();areaSet("dp");go("home")});
  const s=$("areasair");if(s)s.onclick=()=>HOST.sair();
  window.scrollTo(0,0);
}
/* sem área escolhida, qualquer tela mostra a escolha (o portão de acesso e o horário vêm antes) */
const _goArea=go;
go=function(r,keep){
  document.body.classList.remove("cc-esc");
  if(estadoAcesso()!=="ok"||(typeof xoFora==="function"&&xoFora())||areaAtual())return _goArea.apply(this,arguments);
  ROUTE=r;areaEscolha();
};
/* no Departamento Pessoal, botão para ir à Central */
const _dqArea=desenharQuem;
desenharQuem=function(){
  const out=_dqArea.apply(this,arguments);
  try{const q=$("quem");if(q&&!$("qarea")){const b=document.createElement("button");b.className="b sec sm";b.id="qarea";b.style.cssText="width:100%;margin-top:8px";b.textContent="Ir para a Central de Cuidados";b.onclick=areaIrCentral;q.appendChild(b)}}catch(e){console.error(e)}
  return out;
};
if(window.HOST&&HOST.sair){const _sairArea=HOST.sair;HOST.sair=function(){areaSet("");return _sairArea.apply(this,arguments)}}
