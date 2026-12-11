/* ================= PAISI — Plano de Atenção Integral à Saúde do Idoso =================
   Um plano por residente, em config/x_m_pres.paisi[<id do residente>]. Para ninguém digitar duas vezes:
   - o que já está na ficha cadastral (nome, nascimento, estado civil, plano de saúde, diagnóstico, remédios, SUS...)
     aparece preenchido e travado; para mudar, abre-se a ficha (botão "Abrir ficha cadastral");
   - o que dá para aproveitar (vacinas registradas, motivo da institucionalização, riscos, responsável e contatos,
     hospital de emergência) vem sugerido nos campos do plano enquanto eles estiverem vazios.
   Editar: quem edita o Prontuário. Cuidador(a) só consulta. */
const PAISI_TABS=[["dados","Dados básicos"],["rede","Situação e rede de apoio"],["metas","Metas"],["acomp","Acompanhamento"]];
const PAISI_META_COLS=[["meta","Meta"],["acao","Ação"],["prof","Profissional"],["resp","Responsável pela ação"],["mens","Mensuração dos resultados"],["reav","Data de reavaliação","date"],["result","Resultado alcançado"]];
const PAISI_SIT=["Em andamento","Atingida","Parcialmente atingida","Não atingida","Suspensa"];
const paisiDe=rid=>((xmcfg("pres").paisi||{})[rid])||null;
(function(){
  const st=document.createElement("style");
  st.textContent=`.pz-ov .modal{max-width:1320px}
  .pz-tabs{display:flex;gap:18px;border-bottom:1px solid var(--line);margin:8px 0 12px;flex-wrap:wrap}
  .pz-tabs button{background:none;border:0;border-bottom:2px solid transparent;padding:8px 2px;font:inherit;font-size:14px;color:var(--ink);cursor:pointer}
  .pz-tabs button.on{border-bottom-color:var(--verde-medio);color:var(--verde-medio);font-weight:600}
  .pz-tabs sup{background:var(--verde-palido);color:var(--ok-tx);border-radius:10px;padding:0 6px;font-size:11px;margin-left:3px}
  .pz-tab{display:none}.pz-tab.on{display:block}
  .pz-trava input:disabled,.pz-trava textarea:disabled{background:#e9e9e6!important;border:1px dashed #b9b9b3!important;color:#555!important;cursor:not-allowed}
  .pz-tb{width:100%;border-collapse:collapse}.pz-tb th{text-align:left;font-size:12.5px;padding:6px;background:var(--bg,#f6f7f6)}.pz-tb td{padding:4px}.pz-tb input,.pz-tb select{margin:0;min-width:110px}
  .pz-add{width:100%;border:1.5px dashed var(--line);background:none;border-radius:8px;padding:9px;margin:6px 0 14px;cursor:pointer;font:inherit;color:var(--ink)}
  .pz-sec{display:flex;align-items:center;gap:10px;margin:16px 0 4px;font-weight:600}.pz-sec:after{content:"";flex:1;border-top:1px solid var(--line)}`;
  document.head.appendChild(st);
})();
function paisiAbrir(rid){
  const r=resAll().find(x=>x.id===rid);if(!r)return toast("Residente não encontrado.",true);
  try{audit("visu","PAISI — "+resNome(r))}catch(e){}
  const ok=podeEd("pres"),dis=ok?"":" disabled",P=paisiDe(rid)||{},rp=r.resp||{},emp=empresa();
  const perf=(xmcfg("res").perfil||{})[rid]||{},conts=(xmcfg("res").contatos||[]).filter(c=>c.res===rid);
  const vacs=(xmcfg("pres").vacinas||[]).filter(x=>x.res===rid).sort((a,b)=>(a.data||"").localeCompare(b.data||""));
  const meds=(r.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso());
  // sugestões tiradas do que já existe (só entram quando o campo do plano ainda está vazio)
  const sug={curador:(r.anam||{}).curador||"",vacinacao:vacs.map(v=>[v.vac,v.dose,v.data?brDate(v.data):""].filter(Boolean).join(" — ")).join("\n"),
    situacao:r.motivoInst||"",risco:[...(r.riscos||[]).map(x=>"Risco de "+x.toLowerCase()),(r.alergias||"").trim()?"Alergia: "+r.alergias.trim():""].filter(Boolean).join("\n"),
    condFunc:GRAUS[r.grau]||"",remocao:r.hospital?"Hospital de referência: "+r.hospital:"",protecao:[rp.nome?"Responsável presente: "+rp.nome:"",r.relPossui?"Religião / fé":""].filter(Boolean).join("\n")};
  const val=k=>P[k]!=null&&P[k]!==""?P[k]:(sug[k]||"");
  const C=(n,h)=>`<div style="grid-column:span ${n}">${h}</div>`;
  const L=(n,l,v,area)=>C(n,`<label>${l}</label>${area?`<textarea disabled>${esc(v||"")}</textarea>`:`<input value="${esc(v||"")}" disabled>`}`);
  const T=(n,k,l,x="")=>C(n,`<label>${l}</label><input id="pz_${k}" value="${esc(val(k))}" ${x}${dis}>`);
  const A=(n,k,l)=>C(n,`<label>${l}</label><textarea id="pz_${k}"${dis}>${esc(val(k))}</textarea>`);
  const telFam=[rp.tel?(rp.nome||"Responsável")+": "+rp.tel:"",...conts.filter(c=>c.tel).map(c=>c.nome+": "+c.tel)].filter(Boolean).join(" · ");
  const cargos=typeof cgNomes==="function"?cgNomes():[];
  // linhas das tabelas (rede de apoio, genograma, metas, acompanhamento)
  const cel=(c,x)=>{const[k,,t,opts]=c,v=x[k]==null?"":x[k];
    if(t==="sel")return `<select data-k="${k}"${dis}><option value="">Selecione</option>${(typeof opts==="function"?opts():opts).map(o=>{const[a,b]=Array.isArray(o)?o:[o,o];return `<option value="${esc(a)}" ${String(v)===String(a)?"selected":""}>${esc(b)}</option>`}).join("")}</select>`;
    return `<input data-k="${k}" value="${esc(v)}" ${t==="date"?'type="date"':""}${dis}>`};
  const linha=(key,cols,x)=>`<tr data-pr="${key}" data-id="${esc(x.id||"")}">${cols.map(c=>`<td>${cel(c,x)}</td>`).join("")}${ok?`<td><button class="b sec sm" data-pzdel title="Remover linha" type="button">${ic("trash")}</button></td>`:""}</tr>`;
  const tabela=(key,cols,rows,rot)=>`<div class="wrap"><table class="pz-tb"><thead><tr>${cols.map(c=>`<th>${c[1]}</th>`).join("")}${ok?"<th></th>":""}</tr></thead><tbody id="pzb_${key}">${rows.map(x=>linha(key,cols,x)).join("")}</tbody></table></div>${rows.length?"":`<div class="sub" id="pzv_${key}" style="text-align:center;padding:8px">Nenhuma linha. Toque em adicionar para incluir.</div>`}${ok?`<button class="pz-add" data-pzadd="${key}" type="button">+ ${rot}</button>`:""}`;
  const REDE=[["nome","Nome"],["vinc","Vínculo"],["tel","Telefone"],["end","Endereço"]];
  const GENO=[["nome","Nome"],["vinc","Vínculo / parentesco"],["tipo","Pessoa / serviço","sel",["Pessoa","Serviço"]]];
  const metaOpts=()=>[...ov.querySelectorAll('tr[data-pr="metasA"],tr[data-pr="metasP"]')].map(tr=>{const id=tr.dataset.id||(tr.dataset.id=uid8());return [id,tr.querySelector('[data-k="meta"]').value.trim()||"(meta sem nome)"]});
  const ACOMP=[["meta","Meta","sel",()=>[...(P.metasA||[]),...(P.metasP||[])].map(m=>[m.id,m.meta])],["apraz","Aprazamento"],["equipe","Equipe / profissionais envolvidos"],["data","Data","date"],["prof","Nome do profissional / responsável"],["acao","Ação"],["reav","Data da reavaliação","date"],["sit","Situação","sel",PAISI_SIT]];
  const COLS={rede:REDE,geno:GENO,metasA:PAISI_META_COLS,metasP:PAISI_META_COLS,acomp:ACOMP};
  // rede de apoio: na primeira vez, já vem com o responsável e os contatos cadastrados
  const rede0=P.rede||[...(rp.nome?[{nome:rp.nome,vinc:rp.parent||"Responsável legal",tel:rp.tel||"",end:rp.end||""}]:[]),...conts.map(c=>({nome:c.nome,vinc:c.parent||c.papel||"",tel:c.tel||"",end:c.end||""}))];
  const conta=k=>(P[k]||[]).length;
  const end=[r.endereco,r.cidade,r.uf].filter(Boolean).join(" - ");
  const html=`<h3>Plano de Atenção Integral à Saúde do Idoso — PAISI</h3><p class="sub" style="margin:0">${esc(resNome(r))}${P.atualizadoEm?` · atualizado em ${esc(brDate(P.atualizadoEm))}${P.por?" por "+esc(P.por):""}`:" · ainda não preenchido"}${ok?"":" · somente consulta"}</p>
  <div class="pz-tabs">${PAISI_TABS.map(([k,l],i)=>`<button type="button" data-pztab="${k}" class="${i?"":"on"}">${l}${k==="rede"?`<sup>${conta("rede")+conta("geno")}</sup>`:k==="metas"?`<sup>${conta("metasA")+conta("metasP")}</sup>`:k==="acomp"?`<sup>${conta("acomp")}</sup>`:""}</button>`).join("")}</div>
  <div class="pz-tab on" data-pzt="dados">
   <div class="callout" style="margin-bottom:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1">Os campos em cinza vêm da ficha cadastral do residente e não precisam ser digitados de novo.</span><button class="b sec sm" id="pzficha" type="button">${ic("clipboard")} Abrir ficha cadastral</button></div>
   <div class="rf-g pz-trava" style="padding:0">${L(6,"Nome",r.nome)+L(6,"Apelido",r.apelido)+L(3,"Data de nascimento",r.nasc?brDate(r.nasc):"")+L(3,"Estado civil",r.civil)+L(3,"Naturalidade",[r.natCidade,r.natUf].filter(Boolean).join(" - "))+L(3,"Nacionalidade",r.natPais)+
    L(3,"Telefone do idoso",r.tel)+L(9,"Telefone de familiares",telFam)+L(3,"Grau de dependência",GRAUS[r.grau]||"")+L(9,"Plano de saúde",r.planoSaude)+
    L(6,"Diagnóstico médico",r.diag,1)+L(6,"Medicações utilizadas",meds.map(m=>[m.nome,m.dose,m.horarios].filter(Boolean).join(" ")).join("\n"),1)}</div>
   <div class="rf-g" style="padding:0">${C(3,`<label>Idoso interditado *</label><select id="pz_interd"${dis}>${[["","Não"],["1","Sim"]].map(([a,b])=>`<option value="${a}" ${((P.interd!=null?P.interd:(r.anam||{}).curatela)?"1":"")===a?"selected":""}>${b}</option>`).join("")}</select>`)+T(4,"curador","Se interditado — nome do curador")+T(5,"curadorCont","Se interditado — contatos do curador")+
    C(4,`<label>Cargo emissor</label><select id="pz_cargo"${dis}><option value="">Selecione</option>${[...new Set([...cargos,...(P.cargo?[P.cargo]:[])])].map(c=>`<option ${P.cargo===c?"selected":""}>${esc(c)}</option>`).join("")}</select>`)+
    A(8,"vacinacao","Vacinação (sugerida das vacinas registradas)")+A(6,"assistFora","Detalhes da assistência de saúde do idoso fora da casa")+A(6,"servicos","Serviços de saúde ofertados")+
    A(6,"remocao","Serviços de remoção usados em caso de urgência e emergência")+A(6,"regularidade","Regularidade de acompanhamento da equipe")+
    A(4,"atPrim","Atenção primária")+A(4,"atSec","Atenção secundária")+A(4,"atTer","Atenção terciária")+A(6,"condFunc","Condição funcional atual")+A(6,"irVir","Avaliação do direito de ir e vir")}</div>
   <div class="pz-sec">Identificação complementar</div>
   <div class="rf-g pz-trava" style="padding:0">${L(4,"Unidade gestora",emp.fantasia||emp.razao)+C(3,`<label>Prontuário nº</label><input id="pz_pront" value="${esc(P.pront||r.quarto||"")}" placeholder="código do residente"${dis}>`)+L(3,"CNS (Cartão Nacional de Saúde)",perf.cns)+L(2,"Nome social",r.nomeSocial)+
    L(3,"Escolaridade",r.escolaridade)+L(1,"Idade",String(idadeDe(r.nasc)))+L(3,"Identidade de gênero",r.genero)+L(2,"Cor/raça",r.cor)+L(3,"Endereço",end)}</div>
  </div>
  <div class="pz-tab" data-pzt="rede"><div class="rf-g" style="padding:0">${A(12,"situacao","Situação-problema")}</div>
   <label style="margin-top:10px">Rede de apoio ${P.rede?"":`<span class="sub">(já trouxe o responsável e os contatos cadastrados)</span>`}</label>${tabela("rede",REDE,rede0,"Adicionar pessoa à rede de apoio")}
   <label>Genograma / ecomapa</label>${tabela("geno",GENO,P.geno||[],"Adicionar pessoa ou serviço")}
   <div class="rf-g" style="padding:0">${A(12,"genoObs","Observação do genograma / ecomapa")+A(6,"protecao","Fatores de proteção")+A(6,"risco","Fatores de risco")}</div></div>
  <div class="pz-tab" data-pzt="metas"><label>Metas assistenciais</label>${tabela("metasA",PAISI_META_COLS,P.metasA||[],"Adicionar meta assistencial")}
   <label>Metas pactuadas com o residente / família / cuidador</label>${tabela("metasP",PAISI_META_COLS,P.metasP||[],"Adicionar meta pactuada")}</div>
  <div class="pz-tab" data-pzt="acomp"><label>Acompanhamento das metas (assistenciais e pactuadas)</label>${tabela("acomp",ACOMP,P.acomp||[],"Adicionar acompanhamento")}<p class="sub">Cadastre uma meta na aba “Metas” para registrar o acompanhamento.</p></div>
  <div class="err" id="pzerr"></div>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;position:sticky;bottom:-22px;background:var(--card);padding:10px 0"><button class="b sec" id="pzcx" type="button">${ok?"Cancelar":"Fechar"}</button>${ok?`<button class="b" id="pzsv" type="button">Salvar</button>`:""}</div>`;
  const ov=document.createElement("div");ov.className="ov pz-ov";ov.innerHTML=`<div class="modal" role="dialog">${html}</div>`;document.body.appendChild(ov);mountSteppers(ov);
  const g=s=>ov.querySelector(s);
  g("#pzcx").onclick=()=>ov.remove();
  g("#pzficha").onclick=()=>{ov.remove();openResidente(rid)};
  // ao abrir o acompanhamento, a lista de metas acompanha o que foi digitado na aba Metas
  const atualizaMetas=()=>{const o=metaOpts();ov.querySelectorAll('tr[data-pr="acomp"] [data-k="meta"]').forEach(s=>{const v=s.value;s.innerHTML=`<option value="">Selecione a meta</option>`+o.map(([a,b])=>`<option value="${esc(a)}" ${a===v?"selected":""}>${esc(b)}</option>`).join("")})};
  ov.querySelectorAll("[data-pztab]").forEach(b=>b.onclick=()=>{ov.querySelectorAll("[data-pztab]").forEach(x=>x.classList.toggle("on",x===b));ov.querySelectorAll("[data-pzt]").forEach(t=>t.classList.toggle("on",t.dataset.pzt===b.dataset.pztab));if(b.dataset.pztab==="acomp")atualizaMetas()});
  if(!ok)return ov;
  const ligaDel=()=>ov.querySelectorAll("[data-pzdel]").forEach(b=>b.onclick=()=>b.closest("tr").remove());
  ov.querySelectorAll("[data-pzadd]").forEach(b=>b.onclick=()=>{const k=b.dataset.pzadd;g("#pzb_"+k).insertAdjacentHTML("beforeend",linha(k,COLS[k],{id:uid8()}));const v=g("#pzv_"+k);if(v)v.remove();if(k==="acomp")atualizaMetas();ligaDel()});
  ligaDel();
  g("#pzsv").onclick=()=>{
    const er=m=>{const e=g("#pzerr");e.textContent=m;e.scrollIntoView({block:"nearest"})};
    const v=k=>{const e=g("#pz_"+k);return e?e.value.trim():""};
    const rows=k=>[...ov.querySelectorAll(`tr[data-pr="${k}"]`)].map(tr=>{const o={id:tr.dataset.id||uid8()};tr.querySelectorAll("[data-k]").forEach(i=>o[i.dataset.k]=i.value.trim());return o}).filter(o=>Object.entries(o).some(([a,b])=>a!=="id"&&b));
    if(v("interd")&&!v("curador"))return er("Idoso interditado: informe o nome do curador.");
    const datas=[...rows("metasA"),...rows("metasP"),...rows("acomp")].flatMap(x=>[x.reav,x.data]).filter(Boolean);
    if(datas.some(d=>!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<"1990-01-01"||d>"2100-12-31"))return er("Confira as datas das metas e do acompanhamento (ano inválido).");
    if(!dadosCarregados())return er("Aguarde o sistema terminar de carregar os dados e tente de novo.");
    if(!escritaOk("config","x_m_pres"))return er("Seu perfil não permite alterar o prontuário. Nada foi salvo.");
    const novo={interd:!!v("interd"),curador:v("curador"),curadorCont:v("curadorCont"),cargo:v("cargo"),pront:v("pront"),
      ...Object.fromEntries(["vacinacao","assistFora","servicos","remocao","regularidade","atPrim","atSec","atTer","condFunc","irVir","situacao","genoObs","protecao","risco"].map(k=>[k,v(k)])),
      rede:rows("rede"),geno:rows("geno"),metasA:rows("metasA"),metasP:rows("metasP"),acomp:rows("acomp"),atualizadoEm:hojeIso(),por:(typeof f4Quem==="function"&&f4Quem())||""};
    try{xmsave("pres",{paisi:{...(xmcfg("pres").paisi||{}),[rid]:novo}})}catch(e){console.error(e);return er("Não foi possível salvar: "+e.message)}
    ov.remove();toast("PAISI salvo.");go(ROUTE,true);
  };
  return ov;
}
