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
