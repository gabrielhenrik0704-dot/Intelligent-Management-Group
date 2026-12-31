const AREAS={comunicacao:"Comunicados",folha:"Pagamentos",desempenho:"Avaliações",beneficios:"Benefícios",treinamentos:"Treinamentos"};
const box=document.createElement("div");document.querySelector("main").append(box);
async function loadAreas(){
  const lists=await Promise.all(Object.keys(AREAS).map(k=>api("/records/"+k)));
  box.innerHTML=Object.entries(AREAS).map(([k,name],i)=>`<section class="card card-body mt-3"><h2 class="h5">${name}</h2>${lists[i].items.map(x=>`<div class="border-top py-2"><b>${esc(x.title)}</b> ${x.amount==null?"":Number(x.amount).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}<div>${esc(x.details||"")}</div>${k==="treinamentos"?(x.status==="done"?"Concluído":`<button class="btn btn-sm btn-success" data-course="${x.id}">Concluir</button>`):k==="folha"?(x.status==="done"?"Pago":"Pendente"):""}</div>`).join("")||"Nada por aqui."}</section>`).join("");
}
box.onclick=async e=>{const b=e.target.closest("[data-course]");if(b){try{await api("/records/treinamentos/"+b.dataset.course,"PATCH",{});await loadAreas();}catch(x){say(x.message);}}};
loadAreas().catch(x=>say(x.message));
