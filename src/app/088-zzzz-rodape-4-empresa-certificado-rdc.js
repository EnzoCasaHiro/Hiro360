/* ---------- Rodapé › Empresa (config/geral → empresa), Certificado Digital (config/x_m_docs → certdig)
   e Painel Operacional × RDC 502 (cuidadores escalados por turno × o que a RDC 502/2021 exige) ---------- */
const EMP_CAMPOS=[["razao","Razão social *",2],["fantasia","Nome fantasia *",2],["cnpj","CNPJ *",1],["cnes","CNES",1],["tipoEst","Tipo de estabelecimento de saúde",2],
  ["cep","CEP",1],["logradouro","Endereço *",2],["numero","Nº *",1],["bairro","Bairro *",1],["cidade","Cidade *",1],["uf","UF *",1],
  ["email","E-mail",2],["telefone","Telefone 1 *",1],["telefone2","Telefone 2",1],["site","Site",2]];
const empEndereco=e=>[[e.logradouro,e.numero].filter(Boolean).join(", "),e.bairro,[e.cidade,e.uf].filter(Boolean).join(" - ")].filter(Boolean).join(" - ");
ROD_PG.empresa={
  sub:"Dados da Casa Hiro que saem nos relatórios, contratos, recibos e PDFs.",
  html(){
    const e=empresa(),ed=escritaOk("config","geral");
    const campo=([k,l])=>`<div><label>${l}</label><input data-emp="${k}" value="${esc(e[k]||"")}" ${ed?"":"disabled"}></div>`;
    return `<div class="card"><h2>Dados</h2><div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
      <div style="flex:none;text-align:center"><img src="/logo.png" alt="Logo" style="width:120px;border:1px dashed var(--line);border-radius:10px;padding:8px"><div class="sub" style="max-width:140px">Logo usado no sistema e nos PDFs.</div></div>
      <div style="flex:1;min-width:260px"><div class="grid g2">${EMP_CAMPOS.slice(0,5).map(campo).join("")}</div></div></div>
      <div class="grid g3" style="margin-top:10px">${EMP_CAMPOS.slice(5).map(campo).join("")}</div>
      <h4 style="margin:16px 0 4px">Controle de atraso de medicamentos</h4>
      <div class="row"><div style="max-width:260px"><label>Dose fica atrasada depois de (minutos)</label><input data-emp="tolAtraso" type="number" min="0" max="240" value="${esc(String(e.tolAtraso??30))}" ${ed?"":"disabled"}></div></div>
      <p class="sub">Vale para os avisos de dose atrasada na Central de Cuidados.</p>
      ${ed?`<div class="row" style="margin-top:12px"><button class="b" id="empsave" style="flex:none">Salvar</button></div>`:`<p class="sub">Seu perfil só consulta estes dados.</p>`}</div>`;
  },
  bind(){
    const b=$("empsave");if(!b)return;
    b.onclick=()=>{
      const emp={};document.querySelectorAll("[data-emp]").forEach(el=>emp[el.dataset.emp]=el.value.trim());
      const falta=EMP_CAMPOS.filter(([k,l])=>/\*$/.test(l)&&!emp[k]).map(([,l])=>l.replace(" *",""));
      if(falta.length)return toast("Preencha: "+falta.join(", ")+".",true);
      if(emp.cnpj.replace(/\D/g,"").length!==14)return toast("CNPJ incompleto: são 14 números.",true);
      const t=+emp.tolAtraso;if(!(t>=0&&t<=240))return toast("Atraso de medicamentos: use de 0 a 240 minutos.",true);emp.tolAtraso=t;
      emp.endereco=empEndereco(emp);
      saveCfg({empresa:{...strip(cfgG().empresa||{}),...emp}});toast("Dados da empresa salvos.");go(ROUTE,true);
    };
  }
};
/* ---------- certificado digital: só o controle; o arquivo e a senha não ficam no sistema ---------- */
const certReg=xmRegistro({mod:"docs",key:"certdig",titulo:"Certificados digitais",sub:"Controle de validade. Por segurança, o arquivo do certificado e a senha NÃO ficam no sistema: guarde-os com quem cuida (contador ou direção).",novo:"Cadastrar certificado",
  campos:[{k:"titular",l:"Titular (razão social ou nome) *",d:()=>empresa().razao},{k:"doc",l:"CNPJ do titular",d:()=>empresa().cnpj},{k:"tipo",l:"Tipo",t:"select",opts:["A1 (arquivo, validade de 1 ano)","A3 (cartão ou token, até 3 anos)","Em nuvem"]},
    {k:"usos",l:"Usado para",list:["NF-e / NFS-e","eSocial","Receita Federal (e-CAC)","Conectividade Social / FGTS","Prefeitura","Assinatura de documentos"],ph:"NF-e, eSocial…"},{k:"ac",l:"Certificadora",ph:"Ex.: Serasa, Certisign, Valid"},
    {k:"guarda",l:"Quem guarda / onde fica",ph:"Ex.: contador, cofre da direção"},{k:"emissao",l:"Emissão",t:"date"},{k:"validade",l:"Validade *",t:"date"},{k:"obs",l:"Observações",t:"textarea"}],
  ok:v=>!String(v.titular||"").trim()?"Informe o titular.":!v.validade?"Informe a validade.":null,
  cols:[[x=>`<b>${f6Esc(x.titular)}</b>${x.doc?`<div class="sub">${f6Esc(x.doc)}</div>`:""}`,"Titular"],[x=>f6Esc(x.tipo||""),"Tipo"],[x=>f6Esc(x.usos||""),"Usado para"],[x=>f6Esc(x.guarda||""),"Quem guarda"],[x=>xmVenc(x.validade,30),"Validade"]]});
ROD_PG.certificado={sub:"Certificados digitais da Casa Hiro e quando vencem.",html:()=>certReg(),bind:()=>xmRegBind()};
xmUrg(()=>podeVer("docs")?(xmcfg("docs").certdig||[]).filter(c=>c.validade&&xmDias(c.validade)<=30).map(c=>({nivel:xmDias(c.validade)<0?3:2,tipo:"Certificado digital",titulo:`Certificado ${xmDias(c.validade)<0?"vencido":"vence em "+xmDias(c.validade)+" dia(s)"}: ${c.titular}`,detalhe:c.usos||"",quando:c.validade,rota:"docs"})):[]);
/* ---------- Painel Operacional × RDC 502/2021 ---------- */
const RDC={d:hojeIso()};
function rdcEscalados(d,shifts){
  const cfg=escCfg();let re;try{re=new RegExp(cfg.cargoCuid||"cuidador","i")}catch(e){re=/cuidador/i}
  const out={dia:[],noite:[]};
  integList().filter(i=>!semPonto(i)&&i.turno&&(i.situacao||"Ativo")!=="Desligado"&&re.test(cargoDe(i))).forEach(p=>{
    const e=escalaDia(p,d);if(!(e.on&&e.turno&&shifts.get(e.turno)))return;
    const per=expectedPeriods(d,shifts.get(e.turno)),h0=per[0][0].getHours();(h0>=5&&h0<17?out.dia:out.noite).push(nomeInteg(p));
  });
  return out;
}
ROD_PG.rdc={
  sub:"Cuidadores escalados em cada turno comparados ao mínimo da RDC 502/2021 (Anvisa) para o grau de dependência dos residentes.",
  html(){
    const ex=rdcExigido();let shifts;
    try{shifts=buildShifts()}catch(e){return `<div class="card"><div class="empty">Há turno com horário inválido na escala: ${esc(e.message)}</div></div>`}
    const st=(n,m)=>m===0?`<span class="cc-chip">sem exigência</span>`:n>=m?`<span class="cc-chip">ok</span>`:`<span class="cc-chip al">faltam ${m-n}</span>`;
    const E=rdcEscalados(RDC.d,shifts),dias=Array.from({length:7},(_,i)=>addDaysIso(RDC.d,i));
    return `<div class="card"><div class="row" style="align-items:flex-end"><div style="flex:none"><label>Dia</label><div style="display:flex;gap:6px"><button class="b sec sm" data-rdcd="-1">‹</button><input type="date" id="rdcdata" value="${RDC.d}" style="width:150px"><button class="b sec sm" data-rdcd="1">›</button><button class="b sec sm" data-rdcd="0">Hoje</button></div></div></div>
      <div class="stats" style="margin-top:12px"><div class="stat"><b>${ex.total}</b><span>residentes ativos</span></div><div class="stat"><b>${ex.n1} · ${ex.n2} · ${ex.n3}</b><span>Grau I · II · III</span></div>
       <div class="stat ${E.dia.length<ex.dia?"warn":""}"><b>${E.dia.length} / ${ex.dia}</b><span>cuidadores de dia (escalados / mínimo)</span></div>
       <div class="stat ${E.noite.length<ex.noite?"warn":""}"><b>${E.noite.length} / ${ex.noite}</b><span>cuidadores à noite (escalados / mínimo)</span></div></div>
      <div class="grid g2" style="margin-top:10px"><div><h4 style="margin:6px 0">Dia ${st(E.dia.length,ex.dia)}</h4><div class="sub">${E.dia.length?E.dia.map(esc).join(", "):"Ninguém escalado."}</div></div>
       <div><h4 style="margin:6px 0">Noite ${st(E.noite.length,ex.noite)}</h4><div class="sub">${E.noite.length?E.noite.map(esc).join(", "):"Ninguém escalado."}</div></div></div></div>
     <div class="card"><h2>Próximos 7 dias</h2><div class="wrap"><table><thead><tr><th>Dia</th><th>Dia (escalados / mínimo)</th><th>Noite (escalados / mínimo)</th></tr></thead><tbody>
      ${dias.map(d=>{const x=rdcEscalados(d,shifts);return `<tr><td>${esc(brDate(d))}</td><td>${x.dia.length} / ${ex.dia} ${st(x.dia.length,ex.dia)}</td><td>${x.noite.length} / ${ex.noite} ${st(x.noite.length,ex.noite)}</td></tr>`}).join("")}</tbody></table></div>
      <p class="sub" style="margin-top:8px">Regra da RDC 502/2021: grau I, 1 cuidador para cada 20 residentes (8 horas por dia); grau II, 1 para cada 10 por turno; grau III, 1 para cada 6 por turno. Fração conta como um. Conta como cuidador quem tem no cargo “${esc(escCfg().cargoCuid||"cuidador")}” (ajuste em Escalas e turnos). Turno que começa entre 5h e 17h conta como dia.</p></div>`;
  },
  bind(){
    document.querySelectorAll("[data-rdcd]").forEach(b=>b.onclick=()=>{const n=+b.dataset.rdcd;RDC.d=n===0?hojeIso():addDaysIso(RDC.d,n);go(ROUTE,true)});
    const d=$("rdcdata");if(d)d.onchange=()=>{if(d.value){RDC.d=d.value;go(ROUTE,true)}};
  }
};
