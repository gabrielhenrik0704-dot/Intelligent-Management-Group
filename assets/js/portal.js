const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const day=s=>new Date(s).toLocaleDateString("pt-BR",{timeZone:"UTC"});
const when=s=>s?new Date(s).toLocaleString("pt-BR"):"em aberto";
const label={pending:"Pendente",approved:"Aprovado",rejected:"Rejeitado",accepted:"Assinado",refused:"Recusado",active:"Aguardando assinatura",done:"Assinado"};
let currentSignature=null;
async function api(path,method="GET",data){const r=await fetch("/api"+path,{method,headers:{"Content-Type":"application/json"},body:data&&JSON.stringify(data)});const d=await r.json().catch(()=>({}));if(r.status===401)location.replace("/login.html");if(!r.ok)throw new Error(d.message||"Falha na solicitação.");return d;}
const say=t=>{$("msg").textContent=t;$("msg").classList.remove("d-none");};
const li=t=>`<li class="list-group-item">${t}</li>`;
function closeSignature(){$("signatureModal").classList.add("d-none");$("signatureForm").reset();currentSignature=null;}
function openSignature(kind,item){
 currentSignature={kind,id:item.id};
 const file=item.file_name? `<div class="signature-file"><span>▤</span><div><b>${esc(item.file_name)}</b><small>Arquivo disponibilizado pelo RH</small></div></div>`:`<div class="signature-file"><span>▧</span><div><b>${esc(item.title)}</b><small>Documento digital</small></div></div>`;
 const url=item.file_path?`<a class="signature-open-file" target="_blank" rel="noopener" href="/api/files/${item.id}/download">Abrir documento para leitura ↗</a>`:"<p class='small text-muted'>O RH não anexou um arquivo para visualização. Leia as orientações apresentadas antes de continuar.</p>";
 $("signatureReview").innerHTML=`<div class="signature-doc-title">${esc(item.title)}</div>${file}<div class="signature-instructions">${esc(item.details||item.content||"Documento disponibilizado para conferência e assinatura.")}</div>${url}<div class="signature-timeline"><span class="current"></span><div><b>Documento recebido</b><small>Disponível para sua conferência</small></div><span></span><div><b>Assinatura pendente</b><small>Aguardando sua confirmação</small></div></div>`;
 $("signatureTitle").textContent=kind==="payroll"?"Assinar holerite":"Assinar documento";
 $("signatureHelp").textContent="Confira o arquivo e as informações. A assinatura será registrada no histórico do IMG.";
 $("signatureModal").classList.remove("d-none");$("signatureName").focus();
}
async function load(){
 const [t,l,d,n,p]=await Promise.all([api("/ponto"),api("/leaves"),api("/documents"),api("/notifications"),api("/payroll")]);
 $("times").innerHTML=t.items.slice(0,10).map(x=>li(`${when(x.clock_in)} → ${when(x.clock_out)}`)).join("")||li("Sem registros.");
 $("leaves").innerHTML=l.items.map(x=>li(`${day(x.start_date)} a ${day(x.end_date)} (${x.days} dias): ${label[x.status]}`)).join("")||li("Sem solicitações.");
 window.docsData=d.items;window.payrollData=p.items;\n $("docs").innerHTML=d.items.map(x=>`<article class="signature-card"><div class="signature-card-head"><div><small>DOCUMENTO CORPORATIVO</small><h3>${esc(x.title)}</h3><p>${esc(x.content||"Documento disponibilizado pelo RH.")}</p></div><span class="signature-status ${x.status==="accepted"?"signed":x.status==="refused"?"refused":"pending"}">${label[x.status]||x.status}</span></div>${x.file_path?`<a class="signature-open-file" target="_blank" rel="noopener" href="/api/files/${x.id}/download">Visualizar documento ↗</a>`:""}${x.status==="pending"?`<div class="signature-card-actions"><button class="btn btn-primary btn-sm" data-start-doc="${x.id}">Revisar e assinar</button><button class="btn btn-outline-secondary btn-sm" data-refuse-doc="${x.id}">Recusar documento</button></div>`:`<div class="signature-evidence"><b>${x.status==="accepted"?"Assinado eletronicamente":"Documento recusado"}</b><small>${x.signer_name?"Por "+esc(x.signer_name):"Resposta registrada"} ${x.signed_at?"· "+when(x.signed_at):""}</small></div>`}</article>`).join("")||"Nenhum documento.";
 $("payroll").innerHTML=p.items.map(x=>`<article class="signature-card"><div class="signature-card-head"><div><small>FOLHA DE PAGAMENTO</small><h3>${esc(x.title)}</h3><p>${esc(x.details||"Holerite disponibilizado pelo RH")}</p></div><span class="signature-status ${x.status==="done"?"signed":"pending"}">${x.status==="done"?"Assinado":"Aguardando assinatura"}</span></div>${x.file_path?`<a class="signature-open-file" target="_blank" rel="noopener" href="/api/files/${x.id}/download">Visualizar holerite ↗</a>`:""}${x.status==="active"?`<div class="signature-card-actions"><button class="btn btn-primary btn-sm" data-start-pay="${x.id}">Conferir e assinar holerite</button></div>`:`<div class="signature-evidence"><b>Recebimento confirmado</b><small>${x.signer_name?"Por "+esc(x.signer_name):"Assinatura registrada"} ${x.signed_at?"· "+when(x.signed_at):""}</small></div>`}</article>`).join("")||"Nenhum holerite disponível.";
 $("notifications").innerHTML=n.items.map(x=>`<div class="notice-card"><b>${esc(x.title)}</b><p>${esc(x.message)}</p><small>${when(x.created_at)}</small>${x.read_at?"":" <button class='btn btn-sm btn-outline-primary ms-2' data-notice='${x.id}'>Marcar como lida</button>"}</div>`).join("")||"Nenhuma notificação.";
}
const run=async f=>{try{const r=await f();say(r?.message||"Operação concluída.");await load();}catch(e){say(e.message);}};
$("clock").onclick=()=>run(()=>api("/ponto","POST"));
$("leave").onsubmit=e=>{e.preventDefault();run(()=>api("/leaves","POST",Object.fromEntries(new FormData(e.target))));};
$("docs").onclick=e=>{const b=e.target.closest("[data-start-doc]");if(b){const x=window.docsData?.find(y=>y.id===b.dataset.startDoc);if(x)openSignature("document",x);}};
$("payroll").onclick=e=>{const b=e.target.closest("[data-start-pay]");if(b){const x=window.payrollData?.find(y=>y.id===b.dataset.startPay);if(x)openSignature("payroll",x);}};
$("notifications").onclick=e=>{const b=e.target.closest("[data-notice]");if(b)run(()=>api("/notifications/"+b.dataset.notice,"PATCH",{}));};
$("signatureClose").onclick=closeSignature;
$("signatureModal").onclick=e=>{if(e.target===$("signatureModal"))closeSignature();};
$("signatureForm").onsubmit=e=>{e.preventDefault();if(!currentSignature)return;const name=$("signatureName").value.trim();if(name.length<4){say("Digite seu nome completo.");return;}const target=currentSignature;const request=target.kind==="document"?api("/documents/"+target.id,"PATCH",{status:"accepted",signerName:name}):api("/payroll/"+target.id+"/sign","POST",{signerName:name});run(async()=>{const result=await request;closeSignature();return result;});};
$("docs").addEventListener("click",e=>{const b=e.target.closest("[data-refuse-doc]");if(b&&confirm("Deseja realmente recusar este documento?"))run(()=>api("/documents/"+b.dataset.refuseDoc,"PATCH",{status:"refused",signerName:""}));});
$("out").onclick=async()=>{await api("/auth/logout","POST");location.href="/login.html";};
api("/auth/me").then(d=>{$("hello").textContent="Olá, "+d.user.name;return load();}).catch(e=>say(e.message));
