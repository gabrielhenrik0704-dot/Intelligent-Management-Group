const MODS={recrutamento:["Aberta","Encerrada","Encerrar"],comunicacao:["Ativo","Encerrado","Encerrar"],recrutamento:["Aberta","Encerrada","Encerrar"],desempenho:["Aberta","Concluída","Concluir"],folha:["Pendente","Pago","Marcar pago"],beneficios:["Ativo","Encerrado","Encerrar"],treinamentos:["Pendente","Concluído","Concluir"]};
const PESSOAIS=["folha","desempenho","beneficios","treinamentos"];
const money=v=>v==null?"—":Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function table(heads,rows){$("tableHead").innerHTML=heads.map(h=>`<th>${h}</th>`).join("");$("tableBody").innerHTML=rows.join("");$("rowCount").textContent=`${rows.length} registro(s)`;}
const basePage=loadPage;
loadPage=async key=>{
  await basePage(key);
  try{
    if(MODS[key]){
      state.items=(await api("/records/"+key)).items;
      if(PESSOAIS.includes(key))state.employees=(await api("/employees")).items;
      $("genericAdd").disabled=false;
      table(["Título","Colaborador","Detalhes","Valor","Status","Ações"],state.items.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.employee||"—")}</td><td>${esc(x.details||"—")}</td><td>${money(x.amount)}</td><td>${MODS[key][x.status==="done"?1:0]}</td><td>${x.status==="done"?"—":`<button class="btn btn-light btn-sm" data-done="${x.id}">${MODS[key][2]}</button>`}</td></tr>`));
    }else if(key==="relatorios"){
      const {items}=await api("/audit");
      table(["Data","Usuário","Ação","Registro","Ações"],items.map(x=>`<tr><td>${new Date(x.created_at).toLocaleString("pt-BR")}</td><td>${esc(x.name||"—")}</td><td>${esc(x.action)}</td><td>${esc(x.entity)}</td><td>—</td></tr>`));
    }else if(key==="colaboradores"||key==="departamentos"){
      [...$("tableBody").rows].forEach((tr,i)=>{if(!state.items[i])return;const c=tr.cells[tr.cells.length-1];if(c.textContent==="—")c.textContent="";c.insertAdjacentHTML("beforeend",` <button class="btn btn-light btn-sm" data-edit="${i}">Editar</button>`);});
    }
  }catch(e){toast(e.message);}
};
const send=(path,method,d)=>api(path,{method,body:JSON.stringify(d)});
$("genericAdd").addEventListener("click",()=>{
  const key=state.page;if(!MODS[key])return;
  const fields=[{name:"title",label:"Título",required:true}];
  if(key==="treinamentos")fields.push({name:"employeeIds",label:"Colaboradores participantes (selecione um ou vários)",type:"multiselect",required:true,options:state.employees.filter(e=>e.status==="active").map(e=>({value:e.id,label:e.name}))});
  else if(PESSOAIS.includes(key))fields.push({name:"employeeId",label:"Colaborador",type:"select",required:true,options:state.employees.filter(e=>e.status==="active").map(e=>({value:e.id,label:e.name}))});
  if(key==="folha")fields.push({name:"file",label:"Anexar holerite pelo explorador de arquivos (PDF, Word ou imagem)",type:"file",required:true,full:true});
  if(["folha","beneficios"].includes(key))fields.push({name:"amount",label:"Valor (R$)"});
  fields.push({name:"details",label:"Detalhes",type:"textarea",full:true});
  openForm($("addLabel").textContent,fields,d=>send("/records/"+key,"POST",d));
});
$("tableBody").addEventListener("click",async e=>{
  const done=e.target.closest("[data-done]"),edit=e.target.closest("[data-edit]");
  if(done){try{await send(`/records/${state.page}/${done.dataset.done}`,"PATCH",{});await loadPage(state.page);}catch(x){toast(x.message);}}
  if(edit){
    const x=state.items[edit.dataset.edit],dep=state.page==="departamentos";
    const f=(name,label,value,required)=>({name,label,value,required});
    openForm("Editar "+x.name,dep?[f("name","Nome",x.name,true),f("costCenter","Centro de custo",x.cost_center)]:[f("name","Nome",x.name,true),f("email","E-mail",x.email,true),f("jobTitle","Cargo",x.job_title),f("phone","Telefone",x.phone)],d=>send(`/${dep?"departments":"employees"}/${x.id}`,"PATCH",d));
  }
});
$("notifyBtn").addEventListener("click",()=>loadPage("notificacoes"));
$("exportBtn").addEventListener("click",()=>{
  if(state.page==="inicio")return;
  const cell=c=>{let t=c.textContent.trim();if(/^[=+\-@]/.test(t))t="'"+t;return `"${t.replace(/"/g,'""')}"`;};
  const csv=[...document.querySelectorAll('[data-view="generic"] tr')].filter(r=>!r.hidden).map(r=>[...r.cells].slice(0,-1).map(cell).join(";")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"}));a.download=state.page+".csv";a.click();
});
