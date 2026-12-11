/* ---------- Rodapé › Cargos da Central de Cuidados (config/x_m_cuid → cargos) ----------
   Nome, sigla do conselho, descrição e responsável técnico. As permissões por cargo ficam para a próxima etapa;
   hoje quem define o que cada pessoa vê é o perfil de acesso (Usuários). O cargo do integrante (ficha do DP)
   usa estes nomes. */
const CG_PADRAO=[["Administrador","","Administrador padrão"],["Cuidador","","Cuidador padrão"],["Técnico de enfermagem","COREN",""],["Enfermeiro","COREN",""],["Médico","CRM",""],["Fisioterapeuta","CREFITO",""],["Nutricionista","CRN",""],["Psicólogo","CRP",""],["Assistente Social","CRESS","Assistente Social padrão"],["Arteterapeuta","",""]];
const cgLista=()=>(xmcfg("cuid").cargos||[]);
const cgNomes=()=>cgLista().map(c=>c.nome).filter(Boolean);
const cgUso=n=>integList().filter(i=>(i.situacao||"Ativo")!=="Desligado"&&estNorm(i.cargo)===estNorm(n)).length;
const cgReg=xmRegistro({mod:"cuid",key:"cargos",titulo:"Cargos da equipe",sub:"Os cargos usados na ficha dos integrantes e no cadastro de usuários. As permissões por cargo virão numa próxima etapa; hoje o que cada pessoa vê é definido pelo perfil de acesso, em Usuários.",novo:"Cadastro de cargos",
  campos:[{k:"nome",l:"Nome do cargo *",ph:"Cuidador, enfermeiro, financeiro…"},{k:"sigla",l:"Sigla do conselho",list:RU_CONS.filter(Boolean),ph:"COREN, CRM…"},{k:"medico",l:"Médico",t:"check"},
    {k:"rt",l:"Responsável técnico",t:"select",opts:()=>[["","—"],...integList().filter(i=>(i.situacao||"Ativo")!=="Desligado").map(i=>[i.id,nomeInteg(i)])]},{k:"desc",l:"Descrição do cargo",t:"textarea",ph:"Breve atribuição do cargo"}],
  ok:(v,x)=>{const n=(v.nome||"").trim();if(!n)return"Informe o nome do cargo.";if(cgLista().some(c=>c.id!==x.id&&estNorm(c.nome)===estNorm(n)))return"Já existe um cargo com esse nome.";v.nome=n;return null},
  cols:[[x=>`<b>${f6Esc(x.nome)}</b>${x.desc?`<div class="sub">${f6Esc(x.desc)}</div>`:""}`,"Cargo"],[x=>f6Esc(x.sigla||"—"),"Sigla"],[x=>x.rt&&S.integrantes[x.rt]?f6Esc(nomeInteg(S.integrantes[x.rt])):"—","Responsável técnico"],[x=>cgUso(x.nome),"Integrantes","n"]]});
ROD_PG.cargos={
  sub:"Cargos da equipe da Central de Cuidados.",
  html(){
    const ed=podeEd("cuid"),tem=new Set(cgNomes().map(estNorm));
    const soltos=[...new Set(integList().filter(i=>(i.situacao||"Ativo")!=="Desligado"&&i.cargo&&!tem.has(estNorm(i.cargo))).map(i=>i.cargo))].sort((a,b)=>a.localeCompare(b,"pt"));
    return (ed&&!cgLista().length?`<div class="callout" style="margin-bottom:12px">Nenhum cargo cadastrado ainda. <button class="b sm" id="cgpadrao">Criar os cargos padrão</button> <span class="sub">(${CG_PADRAO.map(c=>esc(c[0])).join(", ")})</span></div>`:"")
     +(soltos.length?`<div class="callout sand" style="margin-bottom:12px">Cargos que aparecem na ficha dos integrantes e ainda não estão nesta lista: <b>${soltos.map(esc).join(", ")}</b>. ${ed?`<button class="b sm" id="cgsoltos">Cadastrar todos</button>`:""}</div>`:"")
     +cgReg();
  },
  bind(){
    xmRegBind();
    const novos=l=>{const L=cgLista(),em=hojeIso(),por=ccQuemRod();xmsave("cuid",{cargos:[...L,...l.map(([nome,sigla,desc])=>({id:uid8(),nome,sigla,desc,medico:nome==="Médico",rt:"",em,por}))]});toast(l.length+" cargo(s) cadastrado(s).");go(ROUTE,true)};
    const p=$("cgpadrao");if(p)p.onclick=()=>novos(CG_PADRAO);
    const s=$("cgsoltos");if(s)s.onclick=()=>{const tem=new Set(cgNomes().map(estNorm));novos([...new Set(integList().filter(i=>(i.situacao||"Ativo")!=="Desligado"&&i.cargo&&!tem.has(estNorm(i.cargo))).map(i=>i.cargo))].map(n=>[n,"",""]))};
  }
};
const ccQuemRod=()=>(typeof f4Quem==="function"&&f4Quem())||"";
