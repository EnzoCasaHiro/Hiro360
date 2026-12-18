/* ================= RELATÓRIO DE EMERGÊNCIA (Informações para o pronto atendimento) =================
   Uma página A4 para acompanhar o residente ao hospital, montada só com o que já está no sistema:
   ficha cadastral (config/residentes), perfil e contatos (x_m_res), médico e plano (x_m_pres.medresp),
   sinais vitais e glicemia (x_m_pres), evoluções (evo_AAAA) e medicamentos em uso.
   emgDados(r) junta os textos; emgPdf(r) desenha. Fonte Helvetica do jsPDF: só caracteres do Windows-1252. */
const EMG_SN=q=>!q||!q.r?"-":q.r==="s"?"Sim":"Não";
const emgTxt=v=>String(v==null?"":v).replace(/[\u2010-\u2015\u2212]/g,"-").replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/\u2082/g,"2").replace(/[^\x00-\xFF\u20AC\u2022\u2026]/g,"").trim();
/* só o administrador recebe RG, CPF, SUS, filiação e endereço completos; os outros perfis veem os últimos dígitos */
const emgMasc=(s,n)=>{s=String(s||"");const t=s.replace(/[^0-9A-Za-z]/g,"").length;let i=0;return s.replace(/[0-9A-Za-z]/g,c=>++i>t-n?c:"*")};
function emgDados(r,hoje,completo){
  hoje=hoje||hojeIso();
  const comp=completo!==undefined?!!completo:!!(typeof ACC!=="undefined"&&ACC.gestor),cs=(v,n)=>comp||!v?v:emgMasc(v,n),rs=v=>comp||!v?v:"Restrito";
  const an=r.anam||{},aq=an.q||{},XR=xmcfg("res"),perf=(XR.perfil||{})[r.id]||{},XP=xmcfg("pres"),md=(XP.medresp||{})[r.id]||{},rp=r.resp||{};
  const qd=k=>(aq[k]&&aq[k].d)||"",sn=k=>{const s=EMG_SN(aq[k]),d=qd(k);return s==="Sim"&&d?"Sim - "+d:s};
  const idade=typeof idadeDe==="function"?idadeDe(r.nasc):"";
  const contatos=(XR.contatos||[]).filter(c=>c.res===r.id&&c.nome).sort((a,b)=>(+a.prio||9)-(+b.prio||9));
  const ctTxt=c=>[c.nome,c.parent?"("+c.parent+")":"",c.tel].filter(Boolean).join(" ");
  const oc0=[...(an.dx||[]),r.doencas,r.diag].filter(Boolean).map(x=>String(x).trim()).filter(Boolean),outrasCom=oc0.filter((x,i)=>!oc0.some((y,j)=>j!==i&&y.toLowerCase().includes(x.toLowerCase())&&(y.length>x.length||j<i))).join(", ");
  const alergia=(r.alergias||"").trim()||(aq.alergia&&aq.alergia.r==="n"?"Nega alergias":"Não informado");
  const cargos=typeof cgLista==="function"?cgLista():[],rtC=cargos.find(c=>c.rt&&S.integrantes&&S.integrantes[c.rt]);
  const medico=[md.medico||an.medico,md.crm?"CRM "+md.crm:"",md.tel||an.medicoTel].filter(Boolean).join(" - ");
  const vit=(XP.vitais||[]).filter(v=>v.res===r.id).sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||""))).slice(0,3);
  const gl=(XP.glicemia||[]).filter(v=>v.res===r.id);
  const hgt=v=>{const g=gl.filter(x=>x.data===v.data).sort((a,b)=>String(b.hora||"").localeCompare(String(a.hora||"")))[0];return g?g.v+" mg/dL":"-"};
  const evo=(typeof evoAll==="function"?evoAll():[]).filter(e=>e.res===r.id&&e.texto).sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||""))).slice(0,3);
  const meds=(r.meds||[]).filter(m=>(!m.inicio||m.inicio<=hoje)&&(!m.fim||m.fim>=hoje)).map(m=>{const hs=typeof medHoras==="function"?medHoras(m.horarios):[];
    return {nome:[m.nome,m.dose].filter(Boolean).join(" - "),via:m.via||"-",horario:hs.length?hs.join(", "):(m.horarios||"S/N"),obs:[m.controlado?"Controlado":"",m.obs].filter(Boolean).join(" - ")}});
  const riscos=r.riscos||[],RISC=["Queda","Broncoaspiração","Lesão por pressão","Broncoespasmo"];
  return {
    nome:r.nome||resNome(r),apelido:r.apelido&&r.apelido!==r.nome?r.apelido:"",quarto:r.quarto||"",
    ident:[["Nome",r.nome||resNome(r)],["Naturalidade",[r.natCidade,r.natUf,r.natPais].filter(Boolean).join(" - ")],["Data entrada",r.entrada?brDate(r.entrada):""],
      ["Data nasc.",r.nasc?brDate(r.nasc)+(idade!==""?` (${idade} anos)`:""):""],["RG nº",cs(r.rg||"",2)],["CPF nº",cs(r.cpf||"",2)||(r.cpfNao?"Não tem":"")],["Cartão SUS",cs(perf.cns||"",4)],["ID UBS",r.ubs||""],
      ["Pai",rs(r.pai||"")],["Mãe",rs(r.mae||"")],["Sit. conjugal",r.civil||""],["Profissão",r.profissao||""],["Sexo",r.sexo&&r.sexo!=="Não informar"?r.sexo:""],["Escolaridade",r.escolaridade||""],
      ["Endereço",rs([r.endereco,[r.cidade,r.uf].filter(Boolean).join("/")].filter(Boolean).join(", "))],["Tipo sanguíneo",r.tipoSang&&r.tipoSang!=="Não sabe"?r.tipoSang:""],
      ["Responsável",[rp.nome,rp.parent?"("+rp.parent+")":"",rp.tel].filter(Boolean).join(" ")],["Corresponsável",contatos[0]?ctTxt(contatos[0]):""]],
    plano:[md.plano||r.planoSaude,md.cart?"Carteirinha "+md.cart:""].filter(Boolean).join(" - "),
    hospital:r.hospital||md.hosp||"",
    dieta:[r.dieta,r.liquido?"Líquidos: "+r.liquido:""].filter(Boolean).join(" - "),
    peso:r.peso?String(r.peso).replace(".",",")+" kg":"",
    comorb:[["Hipertensão",EMG_SN(aq.has)],["Diabetes",EMG_SN(aq.dm)],["Cardíaco",EMG_SN(aq.cardio)],["DPOC / respiratória",EMG_SN(aq.respira)]],
    outrasCom,vacina:sn("vacina"),implantes:r.implantes||"Não informado",cirurgias:r.cirurgias||qd("cirurgia")||(aq.cirurgia&&aq.cirurgia.r==="n"?"Não":"Não informado"),alergia,
    riscos:RISC.map(x=>[x,riscos.includes(x)?"Sim":"Não"]),outrosRiscos:riscos.filter(x=>!RISC.includes(x)).join(", "),
    rt:rtC?nomeInteg(S.integrantes[rtC.rt])+(rtC.sigla?" ("+rtC.sigla+")":""):"",medico,
    contatos:contatos.slice(0,3).map(ctTxt),
    vitais:vit.map(v=>[brDate(v.data)+(v.hora?" "+v.hora:""),v.pas!=null||v.pad!=null?`${v.pas??"?"}x${v.pad??"?"} mmHg`:"-",v.spo2!=null?v.spo2+"%":"-",v.temp!=null?String(v.temp).replace(".",",")+" °C":"-",v.fr!=null?v.fr+" irpm":"-",v.fc!=null?v.fc+" bpm":"-",hgt(v)]),
    evolucao:evo.map(e=>`${brDate(e.data)}${e.hora?" "+e.hora:""}${e.prof?" - "+e.prof:""}${e.interc?" - INTERCORRÊNCIA":""}: ${String(e.texto).replace(/\s+/g," ").slice(0,300)}`),
    fralda:sn("fralda"),enteral:an.via&&an.via!=="Oral"?an.via:"Não",consciencia:an.consc||"",grau:r.grau?(typeof GRAU_CURTO!=="undefined"&&GRAU_CURTO[r.grau]?GRAU_CURTO[r.grau]:"Grau "+r.grau):"",
    meds,instrucoes:md.samu||"",cuidados:r.cuidados||"",censurado:!comp
  };
}
async function emgPdf(r){
  if(typeof window.jspdf==="undefined"||!window.jspdf.jsPDF||!window.jspdf.jsPDF.API.autoTable)throw new Error("A biblioteca de PDF não carregou. Recarregue a página e tente de novo.");
  const D=emgDados(r),e=empresa(),{jsPDF}=window.jspdf,doc=new jsPDF({orientation:"portrait",unit:"pt",format:"a4",compress:true});
  const W=595.28,M=28,CW=W-2*M,T=emgTxt,VERDE=[30,90,50],VERM=[198,40,40];
  const agora=new Date(),emitido=agora.toLocaleDateString("pt-BR")+" "+agora.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
  const f=(st,sz,cor)=>{doc.setFont("helvetica",st);doc.setFontSize(sz);doc.setTextColor(...(cor||[20,20,20]))};
  const base={theme:"grid",rowPageBreak:"avoid",styles:{font:"helvetica",fontSize:7.8,cellPadding:2,lineColor:[150,150,150],lineWidth:.5,textColor:[20,20,20],overflow:"linebreak"},headStyles:{fillColor:[235,240,236],textColor:[20,20,20],fontStyle:"bold"},margin:{left:M,right:M,bottom:40}};
  const tab=(o)=>{doc.autoTable({...base,...o,styles:{...base.styles,...(o.styles||{})},headStyles:{...base.headStyles,...(o.headStyles||{})}});return doc.lastAutoTable.finalY};
  const titulo=(y,t,cor)=>tab({startY:y,head:[[T(t)]],body:[],headStyles:{fillColor:cor||VERDE,textColor:[255,255,255],halign:"center",fontSize:8.5,cellPadding:1.8}});
  // cabeçalho: logo e casa à esquerda, título à direita
  let lx=M;try{const lg=await logosMarca();doc.addImage(lg.verde,"PNG",M,M-4,36,50,"logoEmg","FAST");lx=M+44}catch(err){console.warn("logotipo fora do PDF",err)}
  f("bold",10.5);doc.text(doc.splitTextToSize(T(e.razao),220),lx,M+10);
  f("normal",8,[70,70,70]);doc.text(doc.splitTextToSize(T([e.endereco,e.telefone2||e.telefone].filter(Boolean).join(" - ")),220),lx,M+36);
  f("bold",13,VERDE);doc.text("INFORMAÇÕES - PRONTO ATENDIMENTO",W-M,M+12,{align:"right"});
  f("normal",8,[70,70,70]);doc.text(T(`Emitido em ${emitido}${D.quarto?" · Quarto "+D.quarto:""}`),W-M,M+26,{align:"right"});
  if(D.censurado){f("bold",7.5,VERM);doc.text("Dados pessoais ocultados: a versão completa é emitida pela administração.",W-M,M+38,{align:"right"})}
  doc.setDrawColor(...VERDE);doc.setLineWidth(1.2);doc.line(M,M+58,W-M,M+58);
  // foto + identificação
  const y0=M+66,FL=120;let fy=y0;
  const foto=typeof xrFoto==="function"?xrFoto(r.id):"";
  if(foto&&/^data:image\/(png|jpe?g)/i.test(foto)){try{doc.addImage(foto,/png/i.test(foto.slice(0,20))?"PNG":"JPEG",M+10,fy,FL-20,FL-20,"emgFoto","FAST");fy+=FL-2}catch(err){console.warn("foto fora do PDF",err)}}
  else{doc.setDrawColor(190,190,190);doc.rect(M+10,fy,FL-20,FL-20);f("normal",8,[120,120,120]);doc.text("sem foto",M+FL/2,fy+(FL-20)/2,{align:"center"});fy+=FL-2}
  const lado=[["PLANO DE SAÚDE",D.plano||"Não tem / não informado"],["HOSPITAL DE EMERGÊNCIA",D.hospital||"Não informado"],["DIETA",D.dieta||"Não informada"],["PESO",D.peso||"-"],["GRAU DE DEPENDÊNCIA",D.grau||"-"]];
  lado.forEach(([a,b])=>{f("bold",8.5);doc.text(T(a),M+FL/2,fy,{align:"center"});f("normal",8.5);const l=doc.splitTextToSize(T(b),FL+10);doc.text(l,M+FL/2,fy+11,{align:"center"});fy+=16+l.length*10});
  const yId=tab({startY:y0,margin:{...base.margin,left:M+FL+18},body:D.ident.map(([a,b])=>[T(a),T(b)]),columnStyles:{0:{fontStyle:"bold",cellWidth:82}},styles:{fontSize:8,cellPadding:1.8}});
  let y=Math.max(yId,fy)+8;
  // comorbidades, histórico e alergias
  y=titulo(y,"COMORBIDADES");
  y=tab({startY:y,head:[D.comorb.map(c=>T(c[0]))],body:[D.comorb.map(c=>T(c[1]))],styles:{halign:"center"}});
  const AL=D.alergia!=="Nega alergias"&&D.alergia!=="Não informado";
  y=tab({startY:y,body:[["Outras comorbidades",T(D.outrasCom||"-")],["Vacinação em dia",T(D.vacina)],["Implantes",T(D.implantes)],["Cirurgias",T(D.cirurgias)],["Reações alérgicas",T(D.alergia)],["Consciência",T(D.consciencia||"-")]],
    columnStyles:{0:{fontStyle:"bold",cellWidth:110}},didParseCell:h=>{if(AL&&h.section==="body"&&h.row.index===4){h.cell.styles.textColor=VERM;h.cell.styles.fontStyle="bold"}}});
  // riscos
  y=titulo(y+6,"RISCOS",VERM);
  y=tab({startY:y,head:[D.riscos.map(c=>T(c[0]))],body:[D.riscos.map(c=>T(c[1]))],styles:{halign:"center"},didParseCell:h=>{if(h.section==="body"&&h.cell.raw==="Sim"){h.cell.styles.textColor=VERM;h.cell.styles.fontStyle="bold"}}});
  if(D.outrosRiscos)y=tab({startY:y,body:[["Outros riscos",T(D.outrosRiscos)]],columnStyles:{0:{fontStyle:"bold",cellWidth:110}}});
  if(D.cuidados)y=tab({startY:y,body:[["Cuidados com o residente",T(D.cuidados)]],columnStyles:{0:{fontStyle:"bold",cellWidth:110}}});
  // acompanhamento profissional e contatos
  y=titulo(y+6,"ACOMPANHAMENTO PROFISSIONAL E CONTATOS");
  y=tab({startY:y,body:[["Resp. técnico",T(D.rt||"-")],["Médico",T(D.medico||"-")],["Contatos de emergência",T(D.contatos.join("  |  ")||"-")]],columnStyles:{0:{fontStyle:"bold",cellWidth:110}}});
  if(D.instrucoes)y=tab({startY:y,body:[["Instruções para emergência",T(D.instrucoes)]],columnStyles:{0:{fontStyle:"bold",cellWidth:110}},bodyStyles:{textColor:VERM}});
  // sinais vitais recentes
  y=titulo(y+6,"SINAIS VITAIS (ÚLTIMAS AFERIÇÕES)");
  y=tab({startY:y,head:[["Data","Pressão arterial","SpO2","Temp. (TAx)","Resp.","F. card.","HGT"]],body:D.vitais.length?D.vitais.map(l=>l.map(T)):[["Nenhuma aferição registrada","","","","","",""]],styles:{halign:"center"}});
  // medicamentos
  y=titulo(y+6,"MEDICAMENTOS DE USO CONTÍNUO");
  y=tab({startY:y,head:[["Medicamento","Via","Horário","Observação"]],body:D.meds.length?D.meds.map(m=>[T(m.nome),T(m.via),T(m.horario),T(m.obs||"-")]):[["Nenhum medicamento em uso cadastrado.","","",""]],columnStyles:{0:{cellWidth:170},1:{cellWidth:60},2:{cellWidth:110}}});
  // evolução
  y=titulo(y+6,"EVOLUÇÃO (ÚLTIMOS REGISTROS)");
  y=tab({startY:y,body:D.evolucao.length?D.evolucao.map(t=>[T(t)]):[["Nenhuma evolução registrada."]]});
  tab({startY:y,body:[["Fraldas",T(D.fralda),"Dieta enteral / sonda",T(D.enteral)]],columnStyles:{0:{fontStyle:"bold",cellWidth:60},2:{fontStyle:"bold",cellWidth:110}}});
  // rodapé em todas as páginas
  const n=doc.getNumberOfPages();
  for(let i=1;i<=n;i++){doc.setPage(i);f("normal",7,[110,110,110]);
    doc.text(T(`Hiro360 - ${e.razao} - emitido em ${emitido}${typeof f4Quem==="function"&&f4Quem()?" por "+f4Quem():""}. Contém dados pessoais e de saúde (LGPD): entregue só à equipe que atende o residente.`),M,842-22,{maxWidth:CW-60});
    doc.text(`Página ${i} de ${n}`,W-M,842-22,{align:"right"})}
  return new Blob([doc.output("arraybuffer")],{type:"application/pdf"});
}
async function emgBaixar(rid){
  const r=resAll().find(x=>x.id===rid);if(!r)return toast("Residente não encontrado.",true);
  try{const blob=await emgPdf(r);try{audit("visu","Relatório de emergência: "+resNome(r))}catch(e){}
    await saveFile(`emergencia_${(typeof fpdfSlug==="function"?fpdfSlug(r.nome||resNome(r)):"residente")}_${hojeIso()}.pdf`,blob)}
  catch(e){console.error(e);toast("Não foi possível gerar o relatório de emergência: "+(e&&e.message?e.message:e),true)}
}
