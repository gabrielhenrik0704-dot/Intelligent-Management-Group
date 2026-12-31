const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const day=s=>new Date(s).toLocaleDateString("pt-BR",{timeZone:"UTC"});
const when=s=>s?new Date(s).toLocaleString("pt-BR"):"em aberto";
const label={pending:"Pendente",approved:"Aprovado",rejected:"Rejeitado",accepted:"Aceito",refused:"Recusado"};
async function api(path,method="GET",data){const r=await fetch("/api"+path,{method,headers:{"Content-Type":"application/json"},body:data&&JSON.stringify(data)});const d=await r.json().catch(()=>({}));if(r.status===401)location.replace("/login.html");if(!r.ok)throw new Error(d.message||"Falha na solicitação.");return d;}
const say=t=>{$("msg").textContent=t;$("msg").classList.remove("d-none");};
const li=t=>`<li class="list-group-item">${t}</li>`;
async function load(){
  const [t,l,d,n,p]=await Promise.all([api("/ponto"),api("/leaves"),api("/documents"),api("/notifications"),api("/payroll")]);
  $("times").innerHTML=t.items.slice(0,10).map(x=>li(`${when(x.clock_in)} → ${when(x.clock_out)}`)).join("")||li("Sem registros.");
  $("leaves").innerHTML=l.items.map(x=>li(`${day(x.start_date)} a ${day(x.end_date)} (${x.days} dias): ${label[x.status]}`)).join("")||li("Sem solicitações.");
  $("docs").innerHTML=d.items.map(x=>`<details class="border rounded p-2 mb-2"><summary>${esc(x.title)}: ${label[x.status]}</summary><p style="white-space:pre-wrap">${esc(x.content||"Documento disponibilizado pelo RH.")}</p>${x.file_path?`<a class="btn btn-outline-primary btn-sm mb-2" href="/api/files/${x.id}/download">Visualizar / baixar arquivo</a>`:""}${x.status==="pending"?`<label class="form-label small">Nome completo para assinatura</label><input class="form-control form-control-sm mb-2" id="sign-${x.id}" placeholder="Digite seu nome completo"><button class="btn btn-success btn-sm" data-id="${x.id}" data-s="accepted">Assinar documento</button> <button class="btn btn-outline-danger btn-sm" data-id="${x.id}" data-s="refused">Recusar</button>`:x.status==="accepted"?`<small class="text-success">Assinado por ${esc(x.signer_name||"colaborador")}.</small>`:""}</details>`).join("")||"Nenhum documento."; 
  $("payroll").innerHTML=p.items.map(x=>`<div class="border rounded p-2 mb-2"><b>${esc(x.title)}</b><p class="small text-muted">${esc(x.details||"Holerite disponível")}</p>${x.file_path?`<a class="btn btn-outline-primary btn-sm me-2" href="/api/files/${x.id}/download">Visualizar / baixar</a>`:""}${x.status==="active"?`<input class="form-control form-control-sm my-2" id="pay-${x.id}" placeholder="Digite seu nome completo"><button class="btn btn-success btn-sm" data-pay="${x.id}">Assinar holerite</button>`:`<span class="badge text-bg-success">Assinado</span>`}</div>`).join("")||"Nenhum holerite disponível."
  $("notifications").innerHTML=n.items.map(x=>`<div class="border rounded p-2 mb-2"><b>${esc(x.title)}</b><p class="mb-1">${esc(x.message)}</p><small class="text-muted">${new Date(x.created_at).toLocaleString("pt-BR")}</small>${x.read_at?"":" <button class=\"btn btn-sm btn-outline-primary ms-2\" data-notice='"+x.id+"'>Marcar como lida</button>"}</div>`).join("")||"Nenhuma notificação.";
}
const run=async f=>{try{const r=await f();say(r?.message||"Feito.");await load();}catch(e){say(e.message);}};
$("clock").onclick=()=>run(()=>api("/ponto","POST"));
$("leave").onsubmit=e=>{e.preventDefault();run(()=>api("/leaves","POST",Object.fromEntries(new FormData(e.target))));};
$("docs").onclick=e=>{const b=e.target.closest("[data-s]");if(b)run(()=>api("/documents/"+b.dataset.id,"PATCH",{status:b.dataset.s,signerName:$("sign-"+b.dataset.id)?.value||""}));};$("payroll").onclick=e=>{const b=e.target.closest("[data-pay]");if(b)run(()=>api("/payroll/"+b.dataset.pay+"/sign","POST",{signerName:$("pay-"+b.dataset.pay)?.value||""}));};
$("notifications").onclick=e=>{const b=e.target.closest("[data-notice]");if(b)run(()=>api("/notifications/"+b.dataset.notice,"PATCH",{}));};
$("out").onclick=async()=>{await api("/auth/logout","POST");location.href="/login.html";};
api("/auth/me").then(d=>{$("hello").textContent="Olá, "+d.user.name;return load();}).catch(e=>say(e.message));
