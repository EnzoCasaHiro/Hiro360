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
