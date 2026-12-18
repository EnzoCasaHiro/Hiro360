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
