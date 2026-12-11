/* ---------- Rodapé › Usuários: contas de login, quem acessa a Central de Cuidados e o cadastro ----------
   Só a administração (o servidor recusa /api/users para os demais).
   Conta (nome, login, senha, administrador) vai para /api/users; perfil e permissões extras em acessos/<conta>;
   CPF, nascimento, telefone, cargo e conselho ficam na ficha do integrante ligada à conta (config/x_m_acesso → vinculos). */
const RU={us:null,erro:"",q:"",cargo:"",todos:null,carregando:false};
const RU_CONS=["","COREN","CRM","CRF","CREFITO","CRN","CRP","CRESS","CRFa","COFFITO","Outro"];
const RU_UFS=["","AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const ruVinc=()=>(typeof xoC==="function"&&xoC().vinculos)||{};
const ruInteg=u=>{const ig=ruVinc()[u.id];return ig&&S.integrantes[ig]?S.integrantes[ig]:null};
const ruPerfil=u=>{const a=S.acessos[u.id];return a&&a.ativo!==false?perfis()[a.perfil]||null:null};
const ruCentral=u=>!!u.admin||(()=>{const p=ruPerfil(u);return !!p&&["res","pres","cuid"].some(m=>(+(p.mods||{})[m]||0)>=1)})();
/* extras da própria conta (cada pessoa lê o próprio registro de acesso) */
const ruExtras=uid=>{const a=S.acessos[uid||ACC.uid]||{};return{verEvo:(a.extras||{}).verEvo!==false,exigeSv:!!(a.extras||{}).exigeSv}};
async function ruCarrega(){
  if(RU.carregando||!window.HOST)return;RU.carregando=true;
  try{RU.us=(await HOST.api("/api/users")).users||[];RU.erro=""}catch(e){RU.erro=e.message||"Não foi possível carregar as contas.";console.error(e)}
  RU.carregando=false;if(ROUTE==="rod_usuarios")go(ROUTE,true);
}
const ruCargos=()=>{const s=new Set(cgNomes());integList().forEach(i=>{if(i.cargo)s.add(i.cargo)});return[...s].sort((a,b)=>a.localeCompare(b,"pt"))};
ROD_PG.usuarios={
  sub:"Contas de login da equipe. Na Central de Cuidados aparecem só as pessoas que têm acesso a ela.",
  html(){
    if(!window.HOST)return `<div class="card"><div class="empty">O cadastro de contas existe só na versão hospedada (Hostinger).</div></div>`;
    if(RU.todos===null)RU.todos=!rodNaCentral();
    if(!RU.us){ruCarrega();return `<div class="card"><div class="empty">${RU.erro?esc(RU.erro):"Carregando as contas…"}</div></div>`}
    const q=estNorm(RU.q),L=RU.us.filter(u=>(RU.todos||ruCentral(u))&&(!q||estNorm(u.name+" "+u.username).includes(q))&&(!RU.cargo||estNorm((ruInteg(u)||{}).cargo||"")===estNorm(RU.cargo))).sort((a,b)=>a.name.localeCompare(b.name,"pt"));
    const lin=u=>{const ig=ruInteg(u),p=ruPerfil(u);return `<div class="doc" ${u.active?"":'style="opacity:.6"'}><div class="cc-foto">${esc((u.name||"?").slice(0,1).toUpperCase())}</div>
      <div class="grow" style="margin-left:10px"><div class="nm"><a href="#" data-rue="${esc(u.id)}">${esc(u.name)}</a> ${u.active?"":'<span class="chip">suspenso</span>'}</div>
      <div class="sub"><b>Login:</b> ${esc(u.username)} · <b>Administrador:</b> ${u.admin?"sim":"não"} · <b>Cargo:</b> ${esc((ig&&ig.cargo)||"—")} · <b>Perfil:</b> ${esc(u.admin?"Administração":p?p.nome:"sem perfil")}${u.last_login?" · último acesso "+esc(new Date(u.last_login).toLocaleString("pt-BR")):" · nunca entrou"}</div></div>
      <button class="b sec sm" data-rue="${esc(u.id)}">${ic("edit")} Editar</button></div>`};
    return `<div class="card"><div class="row" style="align-items:flex-end">
      <div style="flex:2;min-width:180px"><label>Filtrar usuários</label><input id="ruq" placeholder="Nome ou login" value="${esc(RU.q)}"></div>
      <div><label>Cargo</label><select id="rucargo"><option value="">Todos os cargos</option>${ruCargos().map(c=>`<option ${c===RU.cargo?"selected":""}>${esc(c)}</option>`).join("")}</select></div>
      <div><label>Mostrar</label><select id="rutodos"><option value="0" ${RU.todos?"":"selected"}>Quem acessa a Central de Cuidados</option><option value="1" ${RU.todos?"selected":""}>Todas as contas</option></select></div>
      <button class="b" id="runovo" style="flex:none">${ic("plus")} Cadastro de Usuário</button></div></div>
     <div class="card">${L.length?L.map(lin).join(""):`<div class="empty">Nenhuma conta com esse filtro.</div>`}</div>`;
  },
  bind(){
    const q=$("ruq");if(q)q.onchange=()=>{RU.q=q.value;go(ROUTE,true)};
    const c=$("rucargo");if(c)c.onchange=()=>{RU.cargo=c.value;go(ROUTE,true)};
    const t=$("rutodos");if(t)t.onchange=()=>{RU.todos=t.value==="1";go(ROUTE,true)};
    const n=$("runovo");if(n)n.onclick=()=>ruForm(null);
    document.querySelectorAll("[data-rue]").forEach(b=>b.onclick=e=>{e.preventDefault();ruForm((RU.us||[]).find(u=>u.id===b.dataset.rue))});
  }
};
function ruForm(u){
  const novo=!u,ig=u?ruInteg(u):null,a=u?S.acessos[u.id]||{}:{},ex=u?ruExtras(u.id):{verEvo:true,exigeSv:false};
  const ligados=new Set(Object.entries(ruVinc()).filter(([uid])=>!u||uid!==u.id).map(([,i])=>i));
  const igs=integList().filter(i=>(i.situacao||"Ativo")!=="Desligado"&&!ligados.has(i.id)).sort((x,y)=>nomeInteg(x).localeCompare(nomeInteg(y),"pt"));
  const v=k=>esc((ig&&ig[k])||""),opt=(l,s)=>l.map(x=>`<option value="${esc(x)}" ${x===s?"selected":""}>${esc(x||"—")}</option>`).join("");
  const cargos=ruCargos();if(ig&&ig.cargo&&!cargos.includes(ig.cargo))cargos.push(ig.cargo);
  const ov=openModal(`<h3>${novo?"Novo usuário":"Editar usuário"}</h3>
   <h4 style="margin:6px 0 2px">Conta de login</h4>
   <div class="row"><div><label>Nome *</label><input id="run" maxlength="120" value="${esc(u?u.name:"")}"></div><div><label>Login *</label><input id="rul" maxlength="40" autocapitalize="none" placeholder="ex.: maria.souza" value="${esc(u?u.username:"")}" ${novo?"":"disabled"}></div></div>
   <div class="row"><div><label>${novo?"Senha provisória * (mínimo 8)":"Nova senha (deixe em branco para manter)"}</label><input id="rus" type="password" autocomplete="new-password"><label style="display:flex;gap:6px;align-items:center;font-weight:400;margin-top:4px"><input type="checkbox" id="rusv"> Mostrar senha</label></div>
    <div><label>Perfil de acesso</label><select id="rup">${perfOpts(a.perfil||(novo?"cuidador":"leitura"))}</select></div></div>
   <label style="display:flex;gap:8px;align-items:center;font-weight:400;color:var(--ink)"><input type="checkbox" id="rua" ${u&&u.admin?"checked":""}> Administrador (vê tudo e gerencia contas)</label>
   ${u?`<label style="display:flex;gap:8px;align-items:center;font-weight:400;color:var(--ink)"><input type="checkbox" id="ruat" ${u.active?"checked":""}> Conta ativa (desmarque para suspender)</label>`:""}
   <h4 style="margin:14px 0 2px">Ficha do integrante</h4>
   <div class="sub">Os dados abaixo ficam na ficha do integrante (a mesma do Departamento Pessoal).</div>
   <label>Integrante</label><select id="rui"><option value="">Criar ficha nova</option>${igs.map(i=>`<option value="${esc(i.id)}" ${ig&&ig.id===i.id?"selected":""}>${esc(nomeInteg(i))}${i.cargo?" — "+esc(i.cargo):""}</option>`).join("")}</select>
   <div class="row"><div><label>Cargo principal *</label><select id="ruc"><option value=""></option>${opt(cargos,ig&&ig.cargo)}</select></div><div><label>Nome na etiqueta</label><input id="ruet" maxlength="40" value="${v("etiqueta")}"></div></div>
   <div class="row"><div><label>CPF</label><input id="rucpf" maxlength="14" placeholder="000.000.000-00" value="${v("cpf")}"><label style="display:flex;gap:6px;align-items:center;font-weight:400;margin-top:4px"><input type="checkbox" id="ruest" ${ig&&ig.estrangeiro?"checked":""}> Estrangeiro (sem CPF)</label></div>
    <div><label>Nascimento</label><input id="runa" type="date" value="${v("nascimento")}"></div></div>
   <div class="row"><div><label>Conselho</label><select id="rucs">${opt(RU_CONS,ig&&ig.conselho)}</select></div><div><label>Número</label><input id="rucn" maxlength="20" value="${v("conselhoNum")}"></div><div><label>UF</label><select id="rucu">${opt(RU_UFS,ig&&ig.conselhoUf)}</select></div></div>
   <div class="row"><div><label>Especialidade</label><input id="rusp" maxlength="80" value="${v("especialidade")}"></div><div><label>Telefone</label><input id="rutel" maxlength="20" value="${v("telefone")}"></div></div>
   <h4 style="margin:14px 0 2px">Preferências da Central de Cuidados</h4><div class="sub">Valem só nas telas da Central e não restringem o acesso: quem tem o Prontuário no perfil continua vendo tudo lá.</div>
   <label style="display:flex;gap:8px;align-items:center;font-weight:400;color:var(--ink)"><input type="checkbox" id="rxe" ${ex.verEvo?"checked":""}> Visualiza evoluções de outros usuários na Central de Cuidados</label>
   <label style="display:flex;gap:8px;align-items:center;font-weight:400;color:var(--ink)"><input type="checkbox" id="rxs" ${ex.exigeSv?"checked":""}> Exige preenchimento dos sinais vitais (antes da evolução do dia)</label>
   <div class="err" id="ruerr"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="b sec" id="rucx">Cancelar</button><button class="b" id="ruok">Salvar</button></div>`);
  const g=s=>ov.querySelector(s),err=t=>{g("#ruerr").textContent=t};
  g("#rucx").onclick=()=>ov.remove();
  g("#rusv").onchange=()=>{g("#rus").type=g("#rusv").checked?"text":"password"};
  g("#rui").onchange=()=>{const i=S.integrantes[g("#rui").value]||{};
    // troca de ficha: todos os campos passam a ser os da ficha escolhida (nada da ficha anterior fica no formulário)
    if(i.cargo){const s=g("#ruc");if(![...s.options].some(o=>o.value===i.cargo))s.insertAdjacentHTML("beforeend",`<option value="${esc(i.cargo)}">${esc(i.cargo)}</option>`)}g("#ruc").value=i.cargo||"";
    [["#ruet","etiqueta"],["#rucpf","cpf"],["#runa","nascimento"],["#rucn","conselhoNum"],["#rusp","especialidade"],["#rutel","telefone"],["#rucs","conselho"],["#rucu","conselhoUf"]].forEach(([s,k])=>{g(s).value=i[k]||""});
    g("#ruest").checked=!!i.estrangeiro};
  g("#ruok").onclick=async()=>{
    const nome=g("#run").value.trim(),login=g("#rul").value.trim().toLowerCase(),senha=g("#rus").value,adm=g("#rua").checked,cargo=g("#ruc").value,est=g("#ruest").checked,cpf=g("#rucpf").value.trim();
    if(!nome)return err("Informe o nome.");if(novo&&!login)return err("Informe o login.");if(novo&&!senha)return err("Informe a senha provisória.");if(!cargo)return err("Escolha o cargo principal.");
    if(cpf&&!est&&cpf.replace(/\D/g,"").length!==11)return err("CPF incompleto: são 11 números.");
    const bt=g("#ruok");bt.disabled=true;
    let conta;
    try{
      if(novo)conta=(await HOST.api("/api/users",{method:"POST",json:{name:nome,username:login,password:senha,admin:adm}})).user;
      else{const c={};if(nome!==u.name)c.name=nome;if(senha)c.password=senha;if(adm!==!!u.admin)c.admin=adm;const at=g("#ruat");if(at&&at.checked!==!!u.active)c.active=at.checked;
        conta=Object.keys(c).length?(await HOST.api("/api/users/"+u.id,{method:"PATCH",json:c})).user:u}
    }catch(e){bt.disabled=false;return err(e.message||"Não foi possível salvar a conta.")}
    try{
      put("acessos",conta.id,{...strip(S.acessos[conta.id]||{}),perfil:g("#rup").value,ativo:S.acessos[conta.id]?S.acessos[conta.id].ativo!==false:true,obs:nome,extras:{verEvo:g("#rxe").checked,exigeSv:g("#rxs").checked},...(novo?{por:ACC.uid,em:new Date().toISOString()}:{})});
      let igId=g("#rui").value;const antes=igId?S.integrantes[igId]:null;
      const ficha={cargo,etiqueta:g("#ruet").value.trim(),estrangeiro:est,cpf:est?"":cpf,nascimento:g("#runa").value,conselho:g("#rucs").value,conselhoNum:g("#rucn").value.trim(),conselhoUf:g("#rucu").value,especialidade:g("#rusp").value.trim(),telefone:g("#rutel").value.trim()};
      if(antes)put("integrantes",igId,{...strip(antes),...ficha});
      else{igId=uid8();put("integrantes",igId,{nome:nome.split(/\s+/)[0],nomeCompleto:nome,depto:/cuidador/i.test(cargo)?"Cuidadores(a)":/enferm/i.test(cargo)?"Enfermagem":"Outro",turno:"",dias:[0,1,2,3,4],situacao:"Ativo",...ficha})}
      xmsave("acesso",{vinculos:{...ruVinc(),[conta.id]:igId}});
      audit("perm",(novo?"criou a conta ":"alterou a conta ")+conta.username);
    }catch(e){console.error(e);toast("A conta foi salva, mas a ficha ou o perfil não: "+(e.message||e),true)}
    ov.remove();toast(novo?"Usuário criado. Passe o login e a senha provisória à pessoa.":"Usuário atualizado.");
    RU.us=null;go(ROUTE,true);
  };
}
