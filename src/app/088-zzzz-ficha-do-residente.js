/* ================= FICHA CADASTRAL DO RESIDENTE (modelo em seções) =================
   Uma ficha só para "Novo residente" e "Editar" no Departamento Pessoal e para o "Cadastro de Residente" da Central de Cuidados.
   Grava no cadastro de sempre (config/residentes). Cartão SUS e religião vão para o perfil do residente (x_m_res.perfil),
   os outros contatos para "Contatos e vínculos" (x_m_res.contatos) e a foto para x_foto_<id> — os mesmos lugares das outras telas. */
const RF_CIVIL=["Solteiro(a)","Casado(a)","União estável","Divorciado(a)","Separado(a)","Viúvo(a)"];
const RF_ESCOL=["Não alfabetizado(a)","Fundamental incompleto","Fundamental completo","Médio incompleto","Médio completo","Superior incompleto","Superior completo","Pós-graduação"];
const RF_COR=["Branca","Preta","Parda","Amarela","Indígena","Não declarada"];
const RF_GEN=["Mulher cisgênero","Homem cisgênero","Mulher trans","Homem trans","Não binário","Outra","Prefere não informar"];
const RF_SEXO=["Não informar","Feminino","Masculino"];
const RF_ATEND=["1 - Residente","2 - Centro-dia","3 - Curta permanência"];
const RF_SANG=["A+","A-","B+","B-","AB+","AB-","O+","O-","Não sabe"];
const RF_INST=["A própria pessoa","Família","Ministério Público","Poder Judiciário","Assistência social (CREAS/CRAS)","Hospital","Outro"];
const RF_LIQ=["Normal (fina)","Néctar","Mel","Pudim"];
const RF_PAG=["Boleto","PIX","Transferência","Cartão","Dinheiro","Débito automático"];
const RF_RISCOS=["Queda","Broncoaspiração","Lesão por pressão","Broncoespasmo","Agressão","Fuga"];
/* anamnese de ingresso (FOR-ADM-01): [chave, pergunta, o que detalhar, campo da ficha que já guarda o detalhe, risco que marca quando a resposta é Sim] */
const RF_AQ={
  saude:[["alergia","Tem alergia a medicamento, alimento ou material?","a quê e qual a reação","alergias"],["medcont","Usa medicação contínua?","os remédios ficam em “Medicamentos em uso”"],
    ["covid","Já teve covid-19?","há quanto tempo"],["vacina","A vacinação está em dia?","traga a carteira de vacinação"],["caminha","Caminha sem ajuda?","se não: bengala, andador ou cadeira de rodas"],
    ["cadeira","Usa cadeira de rodas?","consegue ficar em pé para a troca de roupa ou fralda?"],["queda","Já caiu nos últimos 12 meses?","quantas vezes e como","","Queda"],["fratura","Já teve fratura?","onde e quando"],
    ["cirurgia","Já fez cirurgia?","qual e quando","cirurgias"],["lpp","Tem ou já teve lesão por pressão (escara)?","onde","","Lesão por pressão"],["hemat","Tem hematomas hoje?","onde"],
    ["fralda","Usa fralda?","dia, noite ou ambos"],["itu","Tem infecção urinária com frequência?",""],["has","Tem pressão alta?",""],["dm","Tem diabetes?","usa comprimido ou insulina?"],
    ["tireo","Tem doença da tireoide?","qual medicação"],["cardio","Tem problema no coração ou já teve infarto?","acompanhamento e há quanto tempo"],["respira","Tem doença respiratória ou já teve pneumonia?","qual e há quanto tempo"],
    ["audit","Tem perda auditiva?","usa aparelho?"],["oculos","Usa óculos?",""],["fuma","Fuma?","quantos cigarros por dia"],["alcool","Tem histórico de uso abusivo de álcool?",""],["laudo","Trouxe laudo médico e exames anteriores?","quais"]],
  alim:[["restr","Tem restrição alimentar?","quais alimentos","restricoes"],["engasga","Engasga ou se afoga com frequência?","com que frequência","","Broncoaspiração"],["supl","Usa suplemento alimentar?","qual"],
    ["protese","Usa prótese dentária?","superior, inferior ou ambas"],["intestino","Tem intestino preso?","usa medicamento? qual"]],
  cog:[["comunica","Comunica-se bem?",""],["dor","Consegue contar o que sente e onde dói?",""],["avc","Já teve AVC?","há quanto tempo"],["dorme","Dorme bem à noite?",""],
    ["agita","Tem episódios de agitação?","em que horário ou situação"],["agress","Já teve episódios de agressividade?","em quais situações","","Agressão"],
    ["contencao","Hoje usa proteção contra quedas, como grade ou cinto?","qual e quando"],["fuga","Já saiu de casa sem avisar ou se perdeu?","quando","","Fuga"],
    ["convulsao","Já teve convulsões?","usa medicamento? qual"],["suicidio","Tem histórico de tentativa de suicídio?","quando"]]};
const RF_DX=["Parkinson","Alzheimer","Outra demência","Depressão","Esquizofrenia"];
const RF_CONJ=["Vive junto","Não vive junto","Falecido(a)","Separado(a) ou divorciado(a)","Não se aplica"];
const RF_AJUDA=[["alimentação","Alimentação"],["mobilidade","Mobilidade"],["higiene","Higiene"],["outras","Outras"]];
/* grau sugerido pela anamnese (RDC 502): comprometimento cognitivo ou ajuda em alimentação, mobilidade e higiene = III; ajuda em alguma = II; nenhuma = I.
   A classificação oficial é da equipe, em até 48 horas do ingresso. */
function rfGrauSugerido(ajuda,cog){
  if(!cog)return null;
  if(cog==="com")return 3;
  const n=["alimentação","mobilidade","higiene"].filter(x=>ajuda.includes(x)).length;
  if(n===3)return 3;
  return n||ajuda.includes("outras")?2:1;
}
const rfPode=()=>["res","admres"].some(podeEd);
(function(){
  const st=document.createElement("style");
  st.textContent=`.rf-ov .modal{max-width:1280px}
  .rf-sec{border:1px solid var(--line);border-radius:10px;margin:10px 0;overflow:hidden}
  .rf-sec>summary{cursor:pointer;background:var(--bg,#f6f7f6);padding:10px 14px;font-weight:600;font-size:14px}
  .rf-g{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px 12px;padding:10px 14px 14px;align-items:end}
  .rf-g label{margin-top:6px}.rf-g textarea{min-height:56px}
  .rf-sn{display:flex;gap:16px;min-height:38px;align-items:center}.rf-sn label,.rf-ck{display:flex;gap:6px;align-items:center;font-weight:400;color:var(--ink);margin:0}
  .rf-ck{min-height:38px}.rf-foto{width:96px;height:96px;border-radius:50%;object-fit:cover;background:var(--verde-palido);display:flex;align-items:center;justify-content:center;color:var(--verde-medio);font-weight:700;font-size:30px}
  .rf-tab{grid-column:span 12}.rf-tab table{width:100%}
  .rf-sn label{white-space:nowrap}
  .rf-aq{width:100%}.rf-aq td{vertical-align:middle;padding:4px 6px}.rf-aq td:nth-child(2),.rf-aq td:nth-child(3),.rf-aq th:nth-child(2),.rf-aq th:nth-child(3){text-align:center;width:48px}.rf-aq input:not([type]){width:100%}
  @media (max-width:760px){.rf-g>div{grid-column:span 12!important}}`;
  document.head.appendChild(st);
})();
function resFicha(id){
  const ed=id?resAll().find(x=>x.id===id):null;
  const pre=(()=>{const p=window.RES_PRESET;window.RES_PRESET=null;return p||{}})();
  const r=ed||{resp:{},meds:[],plano:{},gerarMens:true,diaVenc:10,sit:"Ativo",grau:1,entrada:hojeIso(),aguaKg:30,atendimento:RF_ATEND[0],...pre};
  const rp=r.resp||{},ok=rfPode(),dis=ok?"":" disabled",XR=xmcfg("res"),perf=(ed&&(XR.perfil||{})[ed.id])||{};
  const conts=ed?(XR.contatos||[]).filter(c=>c.res===ed.id):[];
  const v0=k=>r[k]==null?"":r[k];
  const C=(n,h)=>`<div style="grid-column:span ${n}">${h}</div>`;
  const O=(lst,cur,vazio)=>{const L=lst.map(o=>Array.isArray(o)?o:[o,o]);if(cur!==""&&cur!=null&&!L.some(o=>String(o[0])===String(cur)))L.push([cur,cur]);
    return (vazio!=null?`<option value="">${vazio}</option>`:"")+L.map(([v,l])=>`<option value="${esc(v)}" ${String(cur)===String(v)?"selected":""}>${esc(l)}</option>`).join("")};
  const T=(n,k,l,x="",val)=>C(n,`<label>${l}</label><input id="rf_${k}" value="${esc(val!==undefined?val:v0(k))}" ${x}${dis}>`);
  const S=(n,k,l,lst,vazio,val)=>C(n,`<label>${l}</label><select id="rf_${k}"${dis}>${O(lst,val!==undefined?val:v0(k),vazio)}</select>`);
  const A=(n,k,l,x="",val)=>C(n,`<label>${l}</label><textarea id="rf_${k}" ${x}${dis}>${esc(val!==undefined?val:v0(k))}</textarea>`);
  const SN=(n,k,l,cur)=>C(n,`<label>${l}</label><div class="rf-sn"><label><input type="radio" name="rf_${k}" value="1" ${cur?"checked":""}${dis}> Sim</label><label><input type="radio" name="rf_${k}" value="" ${cur?"":"checked"}${dis}> Não</label></div>`);
  const CK=(n,k,l,cur)=>C(n,`<label class="rf-ck"><input type="checkbox" id="rf_${k}" ${cur?"checked":""}${dis}><span>${l}</span></label>`);
  const SEC=(t,h,aberta=true)=>`<details class="rf-sec" ${aberta?"open":""}><summary>${t}</summary><div class="rf-g">${h}</div></details>`;
  const foto0=ed&&typeof xrFoto==="function"?xrFoto(ed.id):"",fotoTag=f=>f&&/^data:image\//.test(f)?`<img class="rf-foto" src="${esc(f)}" alt="">`:`<div class="rf-foto">${esc((v0("nome")||"?").slice(0,1).toUpperCase())}</div>`;
  const riscos=r.riscos||[];
  const an=r.anam||{},aq=an.q||{},abreAn=!ed;
  const RD=(n,k,l,lst,cur)=>C(n,`<label>${l}</label><div class="rf-sn" style="flex-wrap:wrap">${lst.map(o=>{const[a,t]=Array.isArray(o)?o:[o,o];return `<label><input type="radio" name="rf_${k}" value="${esc(a)}" ${cur===a?"checked":""}${dis}> ${esc(t)}</label>`}).join("")}</div>`);
  const CKM=(n,l,at,lst,cur)=>C(n,`<label>${l}</label><div class="rf-sn" style="flex-wrap:wrap">${lst.map(o=>{const[a,t]=Array.isArray(o)?o:[o,o];return `<label><input type="checkbox" data-${at}="${esc(a)}" ${(cur||[]).includes(a)?"checked":""}${dis}> ${esc(t)}</label>`}).join("")}</div>`);
  const QT=L=>C(12,`<div class="wrap"><table class="rf-aq"><thead><tr><th>Pergunta</th><th>Sim</th><th>Não</th><th>Se sim, conte mais</th></tr></thead><tbody>${L.map(([k,l,h,map])=>{const q=aq[k]||{},cur=q.r||(map&&r[map]?"s":"");
    return `<tr><td>${esc(l)}</td><td><input type="radio" name="rf_aq_${k}" value="s" ${cur==="s"?"checked":""} aria-label="Sim"${dis}></td><td><input type="radio" name="rf_aq_${k}" value="n" ${cur==="n"?"checked":""} aria-label="Não"${dis}></td><td><input id="rf_${map||"aqd_"+k}" value="${esc(map?v0(map):(q.d||""))}" placeholder="${esc(h)}"${dis}></td></tr>`}).join("")}</tbody></table></div>`);
  const grauTxt=(s,atual)=>s?`Pela anamnese, a sugestão é <b>${GRAU_CURTO[s]}</b>. A classificação oficial fica no campo “Grau de dependência (RDC 502)”, em “Saúde e institucionalização”, e é feita pela equipe em até 48 horas do ingresso.${ok&&s!==atual?` <button class="b sec sm" type="button" id="rfgrauusa">Usar ${GRAU_CURTO[s]}</button>`:""}`:"Marque a condição cognitiva e as atividades em que precisa de ajuda para ver o grau sugerido.";
  const medsHtml=()=>{const rr=ed?(resAll().find(x=>x.id===ed.id)||r):r,M=(rr.meds||[]).filter(m=>!m.fim||m.fim>=hojeIso());
    return M.length?`<div class="wrap"><table><thead><tr><th>Medicamento</th><th>Dose e via</th><th>Horários</th><th>Início</th><th>Observação / posologia</th><th>Estoque</th></tr></thead><tbody>${M.map(m=>`<tr><td><b>${esc(m.nome)}</b>${m.controlado?` <span class="pill s-pendencia">controlado</span>`:""}</td><td>${esc([m.dose,m.via].filter(Boolean).join(" · ")||"—")}</td><td>${esc(m.horarios||"—")}</td><td>${m.inicio?esc(brDate(m.inicio)):"—"}</td><td>${esc(m.obs||"")}</td><td>${esc(medEstTxt(m))}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">Nenhum medicamento em uso.</div>`};
  const linhaCt=c=>`<div class="rf-g" data-rfct="${esc(c.id||"")}" style="padding:0 14px">${C(3,`<label>Nome</label><input class="rfcn" value="${esc(c.nome||"")}"${dis}>`)}${C(2,`<label>Parentesco</label><input class="rfcp" value="${esc(c.parent||"")}"${dis}>`)}${C(2,`<label>Telefone</label><input class="rfct" value="${esc(c.tel||"")}"${dis}>`)}${C(3,`<label>Endereço</label><input class="rfcd" value="${esc(c.end||"")}"${dis}>`)}${C(2,`<label class="rf-ck"><input type="checkbox" class="rfce" ${c.papel==="Emergência"?"checked":""}${dis}><span>Emergencial</span></label>`)}</div>`;
  const ctVazias=Array.from({length:Math.max(1,3-conts.length)},()=>({}));
  const html=`<h3>${ed?"Ficha do residente — "+esc(resNome(ed)):"Cadastro de residente"}</h3><p class="sub" style="margin:0 0 6px">Campos com * são obrigatórios.${ok?"":" Você pode consultar, mas seu perfil não permite alterar o cadastro."}</p>
  ${SEC("Dados do residente",
    C(12,`<div style="display:flex;gap:14px;align-items:center"><span id="rffotov">${fotoTag(foto0)}</span>${ok?`<div><label>Foto do residente</label><input type="file" id="rffoto" accept="image/*"><div class="sub">A foto é reduzida automaticamente.</div></div>`:""}</div>`)+
    T(6,"nome","Nome completo *")+T(3,"rg","RG")+C(3,`<label>CPF${ed?"":" *"}</label><input id="rf_cpf" value="${esc(v0("cpf"))}" inputmode="numeric"${dis}><label class="rf-ck" style="min-height:0;margin-top:4px"><input type="checkbox" id="rf_cpfnao" ${r.cpfNao?"checked":""}${dis}><span>Não tem CPF</span></label>`)+
    T(4,"profissao","Profissão")+S(2,"civil","Estado civil",RF_CIVIL,"—")+T(2,"tel","Telefone")+T(2,"nasc","Nascimento *","type=\"date\"")+T(2,"entrada","Entrada na casa *","type=\"date\"")+
    T(2,"cep","CEP",'inputmode="numeric"')+T(5,"endereco","Endereço",'placeholder="Rua, número - bairro"')+T(4,"cidade","Cidade")+T(1,"uf","UF",'maxlength="2"')+
    T(3,"natPais","Naturalidade — país")+T(3,"natCidade","Naturalidade — cidade")+T(2,"natUf","Naturalidade — UF",'maxlength="2"')+S(2,"sexo","Sexo",RF_SEXO)+S(2,"escolaridade","Escolaridade",RF_ESCOL,"—")+
    S(3,"cor","Cor/raça",RF_COR,"—")+T(3,"apelido","Como gosta de ser chamado(a)",'placeholder="Ex.: Dona Maria"')+T(3,"nomeSocial","Nome social (se houver)")+S(3,"genero","Identidade de gênero",RF_GEN,"—")+
    T(4,"mae","Nome da mãe")+T(4,"pai","Nome do pai")+T(2,"quarto","Quarto ou leito")+S(2,"atendimento","Atendimento",RF_ATEND)+
    T(2,"peso","Peso (kg)",'inputmode="decimal"')+T(2,"calcado","Nº do calçado",'inputmode="numeric"')+T(2,"aguaKg","mL de água por kg",'inputmode="numeric"')+SN(2,"filhos","Possui filhos?",!!r.filhos)+T(2,"filhosQtd","Quantos?",'inputmode="numeric"')+
    S(3,"sit","Situação",RES_SIT)+T(3,"saida","Saída (se houver)",'type="date"')+CK(6,"imagemOk","Autorização escrita de uso de imagem assinada",!!r.imagemOk)+
    T(6,"conjuge","Cônjuge (nome)","",an.conjuge||"")+S(6,"conjSit","Situação do cônjuge",RF_CONJ,"—",an.conjSit||""))}
  ${SEC("Medicamentos em uso",`<div class="rf-tab" id="rfmeds">${medsHtml()}</div>`+(!ed?C(12,`<div class="sub">Salve a ficha para incluir os medicamentos.</div>`):ok?
    T(3,"mdn","Novo medicamento","",'')+T(2,"mdd","Dose",'placeholder="Ex.: 50 mg"','')+T(2,"mdv","Via",'placeholder="Ex.: oral"','')+T(2,"mdh","Horários",'placeholder="Ex.: 8h e 20h"','')+T(3,"mdi","Início",'type="date"',hojeIso())+
    T(7,"mdo","Observação / posologia","",'')+CK(3,"mdc","Controlado (dupla conferência)",false)+C(2,`<button class="b sec" id="rfmedadd" type="button">Adicionar medicamento</button>`):""))}
  ${SEC("Saúde e institucionalização",
    SN(2,"temPlano","Possui plano de saúde?",!!r.planoSaude)+T(10,"planoSaude","Qual?")+SN(2,"temDoenca","Possui alguma doença?",!!r.doencas)+T(10,"doencas","Quais?")+
    S(2,"tipoSang","Tipo sanguíneo",RF_SANG,"—")+C(4,`<label>Procedência</label><div class="rf-sn">${["Residência","Hospital","Instituição"].map(p=>`<label><input type="radio" name="rf_procedencia" value="${p}" ${r.procedencia===p?"checked":""}${dis}> ${p}</label>`).join("")}</div>`)+T(3,"procQual","Qual?")+S(3,"instPor","A institucionalização foi determinada por",RF_INST,"Selecione")+
    T(4,"instOutro","Se “Outro”, quem determinou?")+T(8,"motivoInst","Motivo da institucionalização (informado pelo residente e/ou familiares)")+
    T(4,"hospital","Em emergência, para qual hospital encaminhar?")+C(3,`<label>Grau de dependência (RDC 502) *</label><select id="rf_grau"${dis}>${[1,2,3].map(k=>`<option value="${k}" ${+r.grau===k?"selected":""}>${GRAU_CURTO[k]} — ${k===1?"independente":k===2?"até 3 atividades":"todas as atividades"}</option>`).join("")}</select>`)+
    T(2,"sus","Cartão SUS",'inputmode="numeric"',perf.cns||"")+T(1,"ubs","ID UBS")+T(2,"nis","Número do NIS",'inputmode="numeric"')+
    T(2,"nisData","Atualização do NIS",'type="date"')+S(3,"dieta","Dieta",typeof DIETAS!=="undefined"?DIETAS:["Geral"],"Selecione")+S(3,"liquido","Consistência de líquidos",RF_LIQ,"Selecione")+T(4,"funerarioContato","Contato funerário")+
    A(6,"funerarioPlano","Plano funerário")+A(6,"padraoEvo","Padrão atual da evolução do residente")+
    C(12,`<label>Riscos</label><div class="rf-sn" style="flex-wrap:wrap">${RF_RISCOS.map(x=>`<label><input type="checkbox" data-rfrisco="${esc(x)}" ${riscos.includes(x)?"checked":""}${dis}> ${x}</label>`).join("")}</div>`)+
    A(6,"cuidados","Cuidados com o residente",'style="border-color:#c62828"')+A(6,"diag","Diagnóstico médico",'style="border-color:#1565c0"')+
    A(12,"implantes","Implantes")+C(12,`<div class="sub">Alergias e cirurgias ficam na anamnese (Saúde geral); restrições alimentares, em Alimentação.</div>`))}
  ${SEC("Anamnese de ingresso — quem é a pessoa que chega",C(12,`<div class="sub">Ficha FOR-ADM-01: preenchida com a família ou o responsável, com apoio da enfermagem; a pessoa idosa participa sempre que possível. O que já foi pedido nas outras partes desta ficha não se repete aqui.</div>`)+
    T(3,"anData","Data da avaliação",'type="date"',an.data||(ed?"":hojeIso()))+C(9,"")+A(12,"anHab","Hábitos (sono, rotina, fumo, bebida)","",an.habitos||"")+A(12,"anPref","Preferências (música, fé, leitura, jardim, cozinha, programas)","",an.prefs||"")+
    A(12,"anHist","Breve história de vida (trajetória, família, ofício, o que dá sentido ao dia e o que não pode faltar no cuidado)",'style="min-height:90px"',an.historia||""),abreAn)}
  ${SEC("Anamnese de ingresso — saúde geral",QT(RF_AQ.saude)+T(6,"anMed","Médico responsável","",an.medico||"")+T(6,"anMedTel","Telefone do médico","",an.medicoTel||"")+
    C(12,`<div class="sub">Plano de saúde, UBS e hospital de referência ficam em “Saúde e institucionalização”. Ao marcar Sim em queda, lesão por pressão, engasgo, agressividade ou fuga, o risco é marcado também.</div>`),abreAn)}
  ${SEC("Anamnese de ingresso — alimentação",RD(6,"anVia","Via de alimentação",["Oral","Sonda nasogástrica","Gastrostomia"],an.via)+RD(6,"anConsist","Consistência",["Normal","Branda","Amassada","Pastosa"],an.consist)+
    T(3,"anAgua","Água por dia (média de copos)",'inputmode="numeric"',an.agua??"")+RD(3,"anComeSo","Come sem ajuda?",["Sim","Não"],an.comeSo)+C(6,"")+QT(RF_AQ.alim),abreAn)}
  ${SEC("Anamnese de ingresso — cognição, comportamento e sono",RD(12,"anConsc","Consciência",["Consciente e orientada","Às vezes desorientada","Desorientada"],an.consc)+QT(RF_AQ.cog)+
    CKM(8,"Diagnósticos (marque os que constam do laudo)","rfdx",RF_DX,an.dx)+RD(4,"anDxCtrl","Sintomas controlados?",["Sim","Em parte","Não"],an.dxCtrl)+
    C(12,`<div class="sub">Outros diagnósticos: use o campo “Diagnóstico médico”, em “Saúde e institucionalização”.</div>`),abreAn)}
  ${SEC("Anamnese de ingresso — grau de dependência",C(12,`<div class="sub">A família informa o que consta do laudo; a equipe confirma na avaliação de ingresso.</div>`)+RD(6,"anGrauLaudo","Grau no laudo médico",["I","II","III","Não consta"],an.grauLaudo)+
    RD(6,"anCog","Condição cognitiva",[["sem","Sem comprometimento"],["com","Com comprometimento"]],an.cog)+CKM(6,"Precisa de ajuda em","rfaj",RF_AJUDA,an.ajuda)+T(6,"anAjOut","Outras — quais?","",an.ajudaOutras||"")+
    C(12,`<div class="callout" id="rfgrausug">${grauTxt(rfGrauSugerido(an.ajuda||[],an.cog||""),+r.grau)}</div><div class="sub" style="margin-top:6px">Grau I: independente, mesmo com bengala ou andador. Grau II: ajuda em até três atividades de autocuidado (alimentação, mobilidade, higiene), sem comprometimento cognitivo ou com alteração controlada. Grau III: ajuda em todas as atividades de autocuidado ou comprometimento cognitivo. O Centro-Dia e o Acolhimento Temporário atendem os Graus I e II.</div>`),abreAn)}
  ${SEC("Anamnese de ingresso — quem prestou as informações e assinaturas",RD(12,"anInfTipo","Quem prestou as informações",["Pessoa idosa","Familiar","Responsável legal ou curador"],an.infTipo)+
    T(6,"anInfNome","Nome de quem prestou as informações","",an.infNome||"")+T(6,"anInfDoc","CPF ou RG de quem prestou","",an.infDoc||"")+T(6,"anEqNome","Equipe Casa Hiro — nome","",an.eqNome||(ed?"":ccQuemFicha()))+T(6,"anEqDoc","Equipe Casa Hiro — registro profissional","",an.eqDoc||"")+
    RD(12,"anAssin","Assinatura",["Ainda não assinada","Em papel","Eletrônica"],an.assin||"Ainda não assinada")+
    C(12,`<div class="sub">Quem informa declara que os dados são completos e verdadeiros e que avisará a equipe de qualquer mudança de saúde. Os dados de saúde são tratados pela Casa Hiro para o cuidado, conforme a LGPD. Quando a pessoa idosa não puder assinar, assina o responsável legal, com registro da manifestação de vontade dela no prontuário.</div>`),abreAn)}
  ${SEC("Responsável legal (contato 1, responsável principal)",RD(12,"repLegal","Representante legal",["A própria pessoa","Outra pessoa"],an.repLegal)+T(5,"rrn","Nome","",rp.nome||"")+T(3,"rrp","Parentesco","",rp.parent||"")+T(4,"rrc","CPF",'inputmode="numeric"',rp.cpf||"")+T(4,"rrt","Telefone","",rp.tel||"")+T(8,"rre","E-mail",'type="email"',rp.email||"")+T(12,"rrend","Endereço","",rp.end||"")+
    SN(3,"curatela","Curatela ou decisão apoiada?",!!an.curatela)+T(9,"curador","Nome do curador ou apoiador (traga a decisão judicial)","",an.curador||""))}
  ${ok?SEC("Dados financeiros",T(3,"contratoIni","Início do contrato",'type="date"')+T(3,"contratoFim","Término do contrato",'type="date"')+T(2,"diaVenc","Dia do vencimento",'inputmode="numeric"')+T(2,"mensalidade","Mensalidade (R$)",'inputmode="decimal"',r.mensalidade?String(r.mensalidade).replace(".",","):"")+T(2,"renda","Renda (R$)",'inputmode="decimal"',r.renda?String(r.renda).replace(".",","):"")+
    T(6,"rendaObs","Observação sobre a renda",'placeholder="Ex.: recebe um salário mínimo"')+S(3,"formaPag","Forma de pagamento",RF_PAG,"Selecione")+CK(12,"gerarMens","Lançar a mensalidade todo mês em Contas a receber (sem data para acabar)",r.gerarMens!==false),false):""}
  <details class="rf-sec"><summary>Outros contatos (contato 2 da anamnese: emergência, obrigatório)</summary><div style="padding:6px 0 12px" id="rfcts">${conts.map(linhaCt).join("")}${ctVazias.map(linhaCt).join("")}</div>${ok?`<div style="padding:0 14px 12px"><button class="b sec sm" id="rfctmais" type="button">+ Mais um contato</button> <span class="sub">Ficam também em “Contatos e vínculos”. Apague o nome para tirar um contato.</span></div>`:""}</details>
  ${SEC("Valores e crenças",SN(2,"relPossui","Possui religião?",!!(perf.religiao||r.relPossui))+T(4,"religiao","Qual religião","",perf.religiao||"")+SN(2,"relPratica","Praticante?",!!r.relPratica)+SN(2,"relRestr","Restrições religiosas?",!!r.relRestr)+T(12,"relRestrQuais","Especificar as restrições"),false)}
  ${SEC("Observações",A(12,"obs","Observações gerais"),false)}
  <div class="err" id="rferr"></div>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;position:sticky;bottom:-22px;background:var(--card);padding:10px 0"><button class="b sec" id="rfcx">${ok?"Cancelar":"Fechar"}</button>${ok?`<button class="b" id="rfsv">Salvar</button>`:""}</div>`;
  // janela própria (sem fechar ao clicar fora, para não perder o que foi digitado)
  const ov=document.createElement("div");ov.className="ov rf-ov";ov.innerHTML=`<div class="modal" role="dialog">${html}</div>`;document.body.appendChild(ov);mountSteppers(ov);
  const g=s=>ov.querySelector(s);
  g("#rfcx").onclick=()=>ov.remove();
  if(!ok)return ov;
  // campos "Qual?" só valem quando a resposta é Sim
  const liga=(k,alvo)=>{const f=()=>{const s=g(`input[name="rf_${k}"]:checked`),on=!!(s&&s.value);alvo.forEach(a=>{const e=g("#rf_"+a);if(e)e.disabled=!on})};ov.querySelectorAll(`input[name="rf_${k}"]`).forEach(i=>i.onchange=f);f()};
  liga("temPlano",["planoSaude"]);liga("temDoenca",["doencas"]);liga("filhos",["filhosQtd"]);liga("relPossui",["religiao"]);liga("relRestr",["relRestrQuais"]);liga("curatela",["curador"]);
  // anamnese: Sim em queda, engasgo etc. marca o risco; grau sugerido acompanha as respostas
  [...RF_AQ.saude,...RF_AQ.alim,...RF_AQ.cog].filter(q=>q[4]).forEach(([k,,,,risco])=>ov.querySelectorAll(`input[name="rf_aq_${k}"]`).forEach(i=>i.addEventListener("change",()=>{if(i.checked&&i.value==="s"){const c=ov.querySelector(`[data-rfrisco="${risco}"]`);if(c)c.checked=true}})));
  const grauSug=()=>{const s=rfGrauSugerido([...ov.querySelectorAll("[data-rfaj]:checked")].map(i=>i.getAttribute("data-rfaj")),(g('input[name="rf_anCog"]:checked')||{}).value||"");
    const box=g("#rfgrausug");box.innerHTML=grauTxt(s,+g("#rf_grau").value);const u=g("#rfgrauusa");if(u)u.onclick=()=>{g("#rf_grau").value=String(s);grauSug();toast("Grau ajustado no cadastro. Lembre de salvar.")}};
  ov.querySelectorAll('[data-rfaj],input[name="rf_anCog"]').forEach(i=>i.addEventListener("change",grauSug));g("#rf_grau").addEventListener("change",grauSug);grauSug();
  {const ip=g("#rf_instPor"),f=()=>{g("#rf_instOutro").disabled=ip.value!=="Outro"};ip.onchange=f;f()}
  {const c=g("#rf_cpfnao"),f=()=>{g("#rf_cpf").disabled=c.checked};c.onchange=f;f()}
  let fotoNova="";
  const fi=g("#rffoto");if(fi)fi.onchange=async()=>{if(!fi.files[0])return;try{fotoNova=await xrFotoRedimensiona(fi.files[0]);g("#rffotov").innerHTML=fotoTag(fotoNova)}catch(e){console.error(e);fotoNova="";fi.value="";toast("Não foi possível usar a foto: "+e.message,true)}};
  g("#rfctmais").onclick=()=>{g("#rfcts").insertAdjacentHTML("beforeend",linhaCt({}))};
  const ma=g("#rfmedadd");if(ma)ma.onclick=()=>{
    const nome=g("#rf_mdn").value.trim();if(!nome){g("#rf_mdn").focus();return toast("Informe o nome do medicamento.",true)}
    const m={id:uid8(),nome,dose:g("#rf_mdd").value.trim(),via:g("#rf_mdv").value.trim(),horarios:g("#rf_mdh").value.trim(),inicio:g("#rf_mdi").value,obs:g("#rf_mdo").value.trim(),fim:"",controlado:g("#rf_mdc").checked,estoque:""};
    resSave(resAll().map(x=>x.id===ed.id?{...x,meds:[...(x.meds||[]),m]}:x));
    ["mdn","mdd","mdv","mdh","mdo"].forEach(k=>g("#rf_"+k).value="");g("#rf_mdc").checked=false;g("#rfmeds").innerHTML=medsHtml();toast("Medicamento adicionado.");
  };
  g("#rfsv").onclick=()=>{
    const v=k=>{const e=g("#rf_"+k);return e&&!e.disabled?e.value.trim():""},ck=k=>!!(g("#rf_"+k)||{}).checked,sn=k=>{const e=g(`input[name="rf_${k}"]:checked`);return !!(e&&e.value)};
    const er=m=>{const e=g("#rferr");e.textContent=m;e.scrollIntoView({block:"nearest"})};
    const num=x=>{x=String(x||"").replace(/\s|R\$/g,"");if(x.includes(","))x=x.replace(/\./g,"").replace(",",".");return x===""?0:+x};
    const rv=k=>{const e=g(`input[name="rf_${k}"]:checked`);return e?e.value:""},marcados=at=>[...ov.querySelectorAll(`[data-${at}]:checked`)].map(i=>i.getAttribute("data-"+at));
    const sit=g("#rf_sit").value,hj=hojeIso(),dOk=(x,min,max)=>!x||(/^\d{4}-\d{2}-\d{2}$/.test(x)&&x>=min&&x<=max);
    if(!v("nome"))return er("Informe o nome completo.");
    if(v("cpf")&&!validCPF(v("cpf")))return er("CPF do residente inválido.");
    if(!ed&&!v("cpf")&&!ck("cpfnao"))return er("Informe o CPF ou marque “Não tem CPF”.");
    if(v("rrc")&&!validCPF(v("rrc")))return er("CPF do responsável inválido.");
    if(!v("nasc"))return er("Informe a data de nascimento.");if(!v("entrada"))return er("Informe a data de entrada na casa.");
    if(!dOk(v("nasc"),"1900-01-01",hj))return er("Confira a data de nascimento (não pode ser futura nem anterior a 1900).");
    for(const[k,l]of[["entrada","entrada"],["saida","saída"],["contratoIni","início do contrato"],["contratoFim","término do contrato"],["nisData","atualização do NIS"],["anData","avaliação"]])if(!dOk(v(k),"1990-01-01","2100-12-31"))return er(`Confira a data de ${l} (ano inválido).`);
    if(v("saida")&&v("saida")<v("entrada"))return er("A saída não pode ser anterior à entrada.");
    if((sit==="Desligado"||sit==="Óbito")&&!v("saida"))return er("Informe a data de saída.");
    if(v("sus")&&typeof xrCns==="function"&&!xrCns(v("sus")))return er("Número do cartão SUS inválido (confira os 15 dígitos).");
    for(const[k,l,max]of[["mensalidade","a mensalidade",1e7],["renda","a renda",1e7],["peso","o peso",400],["aguaKg","os mL de água por kg",200],["filhosQtd","quantos filhos",40],["calcado","o nº do calçado",60],["anAgua","os copos de água por dia",60]]){const n=num(v(k));if(!isFinite(n)||n<0||n>max)return er(`Confira ${l} (valor inválido).`)}
    if(v("diaVenc")&&!(+v("diaVenc")>=1&&+v("diaVenc")<=31))return er("O dia de vencimento deve ficar entre 1 e 31.");
    for(const k of["uf","natUf"])if(v(k)&&!/^[A-Za-z]{2}$/.test(v(k)))return er("A UF tem 2 letras (ex.: SP).");
    if(sn("curatela")&&!v("curador"))return er("Curatela ou decisão apoiada: informe o nome do curador ou apoiador.");
    if(g("#rfsv").dataset.busy)return;
    const nrm=x=>estNorm(x||"").replace(/\s+/g," ").trim(),avisos=[];
    if(!ed){const L=resAll();
      if(L.some(x=>nrm(x.nome)===nrm(v("nome"))))avisos.push("Já existe um residente com este nome.");
      if(v("quarto")&&L.some(x=>resAtivo(x)&&nrm(x.quarto)===nrm(v("quarto"))&&!/(coletivo|enfermaria)/.test(nrm(x.quarto))))avisos.push("O quarto "+v("quarto")+" já tem outro residente ativo.");
      if(![...ov.querySelectorAll("[data-rfct]")].some(l=>l.querySelector(".rfcn").value.trim()&&l.querySelector(".rfce").checked))avisos.push("Falta o contato de emergência (contato 2 da anamnese, obrigatório) em “Outros contatos”.")}
    const grava=()=>{
      g("#rfsv").dataset.busy="1";
      const rid=ed?ed.id:uid8(),base=(ed&&resAll().find(x=>x.id===ed.id))||r;
      const novo={...base,id:rid,nome:v("nome"),apelido:v("apelido"),nomeSocial:v("nomeSocial"),nasc:v("nasc"),cpf:ck("cpfnao")?"":v("cpf"),cpfNao:ck("cpfnao"),rg:v("rg"),profissao:v("profissao"),civil:v("civil"),tel:v("tel"),
        cep:v("cep"),endereco:v("endereco"),cidade:v("cidade"),uf:v("uf").toUpperCase(),natPais:v("natPais"),natCidade:v("natCidade"),natUf:v("natUf").toUpperCase(),sexo:v("sexo"),escolaridade:v("escolaridade"),cor:v("cor"),genero:v("genero"),
        mae:v("mae"),pai:v("pai"),quarto:v("quarto"),atendimento:v("atendimento"),peso:v("peso")?num(v("peso")):"",calcado:v("calcado"),aguaKg:v("aguaKg")?num(v("aguaKg")):"",filhos:sn("filhos"),filhosQtd:sn("filhos")&&v("filhosQtd")?num(v("filhosQtd")):"",
        sit,entrada:v("entrada"),saida:v("saida"),imagemOk:ck("imagemOk"),
        planoSaude:sn("temPlano")?v("planoSaude"):"",doencas:sn("temDoenca")?v("doencas"):"",tipoSang:v("tipoSang"),procedencia:(g('input[name="rf_procedencia"]:checked')||{}).value||"",procQual:v("procQual"),instPor:v("instPor"),instOutro:v("instOutro"),motivoInst:v("motivoInst"),
        hospital:v("hospital"),grau:+g("#rf_grau").value,ubs:v("ubs"),nis:v("nis"),nisData:v("nisData"),dieta:v("dieta"),liquido:v("liquido"),funerarioContato:v("funerarioContato"),funerarioPlano:v("funerarioPlano"),padraoEvo:v("padraoEvo"),
        riscos:[...ov.querySelectorAll("[data-rfrisco]:checked")].map(i=>i.dataset.rfrisco),cuidados:v("cuidados"),diag:v("diag"),cirurgias:v("cirurgias"),implantes:v("implantes"),alergias:v("alergias"),restricoes:v("restricoes"),
        resp:{...(base.resp||{}),nome:v("rrn"),parent:v("rrp"),tel:v("rrt"),email:v("rre"),cpf:v("rrc"),end:v("rrend")},
        anam:{...(base.anam||{}),data:v("anData"),conjuge:v("conjuge"),conjSit:v("conjSit"),repLegal:rv("repLegal"),curatela:sn("curatela"),curador:v("curador"),habitos:v("anHab"),prefs:v("anPref"),historia:v("anHist"),
          q:Object.fromEntries([...RF_AQ.saude,...RF_AQ.alim,...RF_AQ.cog].map(([k,,,map])=>[k,{r:rv("aq_"+k),...(map?{}:{d:v("aqd_"+k)})}]).filter(([,q])=>q.r||q.d)),
          medico:v("anMed"),medicoTel:v("anMedTel"),via:rv("anVia"),consist:rv("anConsist"),agua:v("anAgua")?num(v("anAgua")):"",comeSo:rv("anComeSo"),consc:rv("anConsc"),dx:marcados("rfdx"),dxCtrl:rv("anDxCtrl"),
          grauLaudo:rv("anGrauLaudo"),cog:rv("anCog"),ajuda:marcados("rfaj"),ajudaOutras:v("anAjOut"),infTipo:rv("anInfTipo"),infNome:v("anInfNome"),infDoc:v("anInfDoc"),eqNome:v("anEqNome"),eqDoc:v("anEqDoc"),assin:rv("anAssin")},
        contratoIni:v("contratoIni"),contratoFim:v("contratoFim"),diaVenc:+v("diaVenc")||10,mensalidade:num(v("mensalidade")),renda:num(v("renda")),rendaObs:v("rendaObs"),formaPag:v("formaPag"),gerarMens:ck("gerarMens"),
        relPossui:sn("relPossui"),relPratica:sn("relPratica"),relRestr:sn("relRestr"),relRestrQuais:sn("relRestr")?v("relRestrQuais"):"",obs:v("obs")};
      // put() só avisa e não grava quando os dados não carregaram ou o perfil não pode: confere antes, para não dizer "salvo" sem ter salvo
      if(!dadosCarregados())return delete g("#rfsv").dataset.busy,er("Aguarde o sistema terminar de carregar os dados e tente de novo.");
      const nega=[["residentes","o cadastro"],["x_m_res","os contatos e o perfil"]].concat(fotoNova?[["x_foto_"+rid,"a foto"]]:[]).find(([id])=>!escritaOk("config",id));
      if(nega)return delete g("#rfsv").dataset.busy,er("Seu perfil não permite alterar "+nega[1]+". Nada foi salvo.");
      try{
        novo.recId=resMensalidade(novo)||novo.recId||null;
        resSave(ed?resAll().map(x=>x.id===rid?novo:x):[...resAll(),novo]);
        // perfil (cartão SUS, religião) e outros contatos: mesmos registros das telas do Departamento Pessoal
        const X=xmcfg("res"),P=X.perfil||{},p0=P[rid]||{},rel=sn("relPossui")?v("religiao"):"",patch={};
        if((p0.cns||"")!==v("sus")||(p0.religiao||"")!==rel)patch.perfil={...P,[rid]:{...p0,cns:v("sus"),religiao:rel,atualizadoEm:hj}};
        let CT=(X.contatos||[]).slice(),mudou=false;
        ov.querySelectorAll("[data-rfct]").forEach(l=>{
          const cid=l.dataset.rfct,nome=l.querySelector(".rfcn").value.trim(),tel=l.querySelector(".rfct").value.trim(),em=l.querySelector(".rfce").checked,parent=l.querySelector(".rfcp").value.trim(),end=l.querySelector(".rfcd").value.trim();
          if(cid){const a=CT.find(c=>c.id===cid&&c.res===rid);if(!a)return;
            if(!nome){CT=CT.filter(c=>c.id!==cid);mudou=true;return}
            const papel=em?"Emergência":(a.papel==="Emergência"?"Outro":a.papel);
            if(a.nome!==nome||(a.tel||"")!==tel||a.papel!==papel||(a.parent||"")!==parent||(a.end||"")!==end){CT=CT.map(c=>c.id===cid?{...c,nome,tel,papel,parent,end}:c);mudou=true}}
          else if(nome){CT.push({id:uid8(),res:rid,nome,parent,end,tel,email:"",papel:em?"Emergência":"Outro",prio:em?1:"",visita:"livre",em:hj,por:ccQuemFicha()});mudou=true}
        });
        if(mudou)patch.contatos=CT;
        if(Object.keys(patch).length)xmsave("res",patch);
        if(fotoNova)xcfgSave("foto_"+rid,{d:fotoNova});
        if(!ed&&typeof esperaAdmitido==="function")esperaAdmitido(novo);
      }catch(e){console.error(e);delete g("#rfsv").dataset.busy;return er("Não foi possível salvar: "+e.message)}
      ov.remove();toast(ed?"Ficha do residente salva.":"Residente cadastrado.");go(ROUTE,true);
    };
    if(avisos.length){g("#rfsv").dataset.busy="1";askConfirm(avisos.join(" ")+" Salvar mesmo assim?","Salvar mesmo assim").then(sim=>{delete g("#rfsv").dataset.busy;if(sim)grava()})}else grava();
  };
  return ov;
}
const ccQuemFicha=()=>(typeof f4Quem==="function"&&f4Quem())||"";
/* "Novo residente" e "Editar" do Departamento Pessoal passam a abrir esta ficha (o registro de quem abriu continua) */
openResidente=function(id){try{if(id)audit("visu",resNome(resAll().find(r=>r.id===id)||{}))}catch(e){}return resFicha(id)};
