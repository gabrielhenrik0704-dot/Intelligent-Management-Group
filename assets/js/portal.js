const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const day=s=>new Date(s).toLocaleDateString("pt-BR",{timeZone:"UTC"});
const when=s=>s?new Date(s).toLocaleString("pt-BR"):"em aberto";
const label={pending:"Pendente",approved:"Aprovado",rejected:"Rejeitado",accepted:"Aceito",refused:"Recusado"};
async function api(path,method="GET",data){const r=await fetch("/api"+path,{method,headers:{"Content-Type":"application/json"},body:data&&JSON.stringify(data)});const d=await r.json().catch(()=>({}));if(r.status===401)location.replace("/login.html");if(!r.ok)throw new Error(d.message||"Falha na solicitação.");return d;}
const say=t=>{$("msg").textContent=t;$("msg").classList.remove("d-none");};
const li=t=>`<li class="list-group-item">${t}</li>`;
async function load(){
  const [t,l,d,n]=await Promise.all([api("/ponto"),api("/leaves"),api("/documents"),api("/notifications")]);
  $("times").innerHTML=t.items.slice(0,10).map(x=>li(`${when(x.clock_in)} → ${when(x.clock_out)}`)).join("")||li("Sem registros.");
  $("leaves").innerHTML=l.items.map(x=>li(`${day(x.start_date)} a ${day(x.end_date)} (${x.days} dias): ${label[x.status]}`)).join("")||li("Sem solicitações.");
  $("docs").innerHTML=d.items.map(x=>`<details class="border rounded p-2 mb-2"><summary>${esc(x.title)}: ${label[x.status]}</summary><p style="white-space:pre-wrap">${esc(x.content)}</p>${x.status==="pending"?`<button class="btn btn-success btn-sm" data-id="${x.id}" data-s="accepted">Aceitar</button> <button class="btn btn-outline-danger btn-sm" data-id="${x.id}" data-s="refused">Recusar</button>`:""}</details>`).join("")||"Nenhum documento.";\n  $("notifications").innerHTML=n.items.map(x=>`<div class="border rounded p-2 mb-2"><b>${esc(x.title)}</b><p class="mb-1">${esc(x.message)}</p><small class="text-muted">${new Date(x.created_at).toLocaleString("pt-BR")}</small>${x.read_at?"":" <button class=\"btn btn-sm btn-outline-primary ms-2\" data-notice="+x.id+">Marcar como lida</button>"}</div>`).join("")||"Nenhuma notificação.";
}
const run=async f=>{try{const r=await f();say(r?.message||"Feito.");await load();}catch(e){say(e.message);}};
$("clock").onclick=()=>run(()=>api("/ponto","POST"));
$("leave").onsubmit=e=>{e.preventDefault();run(()=>api("/leaves","POST",Object.fromEntries(new FormData(e.target))));};
$("docs").onclick=e=>{const b=e.target.closest("[data-s]");if(b)run(()=>api("/documents/"+b.dataset.id,"PATCH",{status:b.dataset.s}));};\n$("notifications").onclick=e=>{const b=e.target.closest("[data-notice]");if(b)run(()=>api("/notifications/"+b.dataset.notice,"PATCH",{}));};
$("out").onclick=async()=>{await api("/auth/logout","POST");location.href="/login.html";};
api("/auth/me").then(d=>{$("hello").textContent="Olá, "+d.user.name;return load();}).catch(e=>say(e.message));
