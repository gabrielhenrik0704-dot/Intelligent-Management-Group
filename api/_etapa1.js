// Retorna true quando a requisição já foi respondida.
import modulos from "./_modulos.js";
import { put, get } from "@vercel/blob";
import { Readable } from "node:stream";
export default async function etapa1({p,req,res,user,sql,send,body,audit,bcrypt,randomUUID}){
  const done=(s,d)=>{send(res,s,d);return true;};
  const [me]=await sql`SELECT u.role,u.employee_id,u.active,e.status FROM users u LEFT JOIN employees e ON e.id=u.employee_id WHERE u.id=${user.sub}`;
  if(!me||!me.active||me.status==="inactive")return done(401,{message:"Acesso desativado."});
  const admin=me.role==="admin", own=me.employee_id, org=user.orgId, m=req.method;
  if(p==="ponto"&&m==="GET")return done(200,{items:await sql`SELECT t.id,t.clock_in,t.clock_out,e.name AS employee FROM time_entries t JOIN employees e ON e.id=t.employee_id WHERE t.organization_id=${org} AND (${admin} OR t.employee_id=${own}) ORDER BY t.clock_in DESC LIMIT 100`});
  if(p==="ponto"&&m==="POST"){
    if(!own)return done(403,{message:"Somente colaboradores registram ponto."});
    let r=await sql`UPDATE time_entries SET clock_out=NOW() WHERE employee_id=${own} AND clock_out IS NULL RETURNING id`;
    const type=r.length?"Saída":"Entrada";
    if(!r.length)await sql`INSERT INTO time_entries(id,organization_id,employee_id) VALUES(${randomUUID()},${org},${own})`;
    return done(200,{message:type+" registrada."});
  }
  const fileMatch=p.match(/^files\/([0-9a-f-]{36})\/download$/i);
  if(fileMatch&&m==="GET"){
    const rows=await sql`SELECT file_path,file_name,file_type,employee_id FROM documents WHERE id=${fileMatch[1]} AND organization_id=${org} UNION ALL SELECT file_path,file_name,file_type,employee_id FROM records WHERE id=${fileMatch[1]} AND organization_id=${org} LIMIT 1`;
    const f=rows[0];if(!f?.file_path||(!admin&&f.employee_id!==own))return done(404,{message:"Arquivo não encontrado ou sem permissão."});
    const blob=await get(f.file_path,{access:"private"});if(!blob)return done(404,{message:"Arquivo não encontrado no armazenamento."});
    res.statusCode=200;res.setHeader("Content-Type",f.file_type||"application/octet-stream");res.setHeader("Content-Disposition","attachment");res.setHeader("Cache-Control","private, no-store");Readable.fromWeb(blob.stream).pipe(res);return true;
  }
  if(p==="documents"&&m==="GET")return done(200,{items:await sql`SELECT d.id,d.title,d.content,d.status,d.file_path,d.file_name,d.file_type,e.name AS employee,ds.signer_name,ds.signed_at FROM documents d JOIN employees e ON e.id=d.employee_id LEFT JOIN document_signatures ds ON ds.document_id=d.id AND ds.decision='signed' WHERE d.organization_id=${org} AND (${admin} OR d.employee_id=${own}) ORDER BY d.created_at DESC LIMIT 100`});
  if(p==="documents"&&m==="POST"&&admin){
    const b=await body(req);
    if(!b.title?.trim()||!b.employeeId||!b.file?.data||!b.file?.name)return done(400,{message:"Informe colaborador, título e selecione um arquivo."});
    const raw=Buffer.from(String(b.file.data).replace(/^data:[^;]+;base64,/,""),"base64");if(!raw.length||raw.length>3000000)return done(413,{message:"O arquivo deve ter até 3 MB."});
    const id=randomUUID(), blob=await put("img/documentos/"+org+"/"+id+"-"+String(b.file.name).replace(/[^\w.-]+/g,"_"),raw,{access:"private",contentType:b.file.type||"application/octet-stream",addRandomSuffix:true});
    const r=await sql`INSERT INTO documents(id,organization_id,employee_id,title,content,file_path,file_name,file_type) SELECT ${id},${org},id,${b.title.trim().slice(0,160)},${b.content||"Documento anexado pelo RH."},${blob.pathname},${String(b.file.name).slice(0,255)},${b.file.type||"application/octet-stream"} FROM employees WHERE id=${b.employeeId} AND organization_id=${org} RETURNING id`;
    if(!r.length)return done(404,{message:"Colaborador não encontrado."});
    await audit(user,"create","document",id);return done(201,{ok:true});
  }
  const doc=p.match(/^documents\/([0-9a-f-]{36})$/i);
  if(doc&&m==="PATCH"&&own){
    const b=await body(req);
    if(!["accepted","refused"].includes(b.status))return done(400,{message:"Resposta inválida."});
    if(b.status==="accepted"&&String(b.signerName||"").trim().toLowerCase()!==String(user.name||"").trim().toLowerCase())return done(400,{message:"Digite seu nome completo exatamente como aparece no cadastro para assinar."});
    if(b.status==="accepted"&&(!/^data:image\\/png;base64,[A-Za-z0-9+/=]+$/.test(String(b.signatureData||""))||String(b.signatureData).length>200000))return done(400,{message:"Desenhe sua assinatura antes de confirmar."});
    const r=await sql`UPDATE documents SET status=${b.status},answered_at=NOW() WHERE id=${doc[1]} AND employee_id=${own} AND status='pending' RETURNING id`;
    if(!r.length)return done(404,{message:"Documento indisponível ou já respondido."});
    await sql`INSERT INTO document_signatures(id,organization_id,document_id,user_id,employee_id,signer_name,decision,signature_data) VALUES(${randomUUID()},${org},${doc[1]},${user.sub},${own},${String(b.signerName||user.name).trim()},${b.status==="accepted"?"signed":"refused"},${b.signatureData||null})`;
    await audit(user,b.status==="accepted"?"sign":"refuse","document",doc[1],{signerName:String(b.signerName||user.name).trim()});
    return done(200,{ok:true,message:b.status==="accepted"?"Documento assinado com sucesso.":"Documento recusado."});
  }
  if(p==="payroll"&&m==="GET"&&own)return done(200,{items:await sql`SELECT r.id,r.title,r.details,r.amount,r.file_path,r.file_name,r.file_type,r.status,r.created_at,ds.signer_name,ds.signed_at FROM records r LEFT JOIN document_signatures ds ON ds.record_id=r.id AND ds.decision='signed' WHERE r.organization_id=${org} AND r.module='folha' AND r.employee_id=${own} ORDER BY r.created_at DESC LIMIT 100`});
  const payroll=p.match(/^payroll\/([0-9a-f-]{36})\/sign$/i);
  if(payroll&&m==="POST"&&own){
    const b=await body(req);
    if(String(b.signerName||"").trim().toLowerCase()!==String(user.name||"").trim().toLowerCase())return done(400,{message:"Digite seu nome completo exatamente como aparece no cadastro."});
    if(!/^data:image\\/png;base64,[A-Za-z0-9+/=]+$/.test(String(b.signatureData||""))||String(b.signatureData).length>200000)return done(400,{message:"Desenhe sua assinatura antes de confirmar."});
    const r=await sql`SELECT id FROM records WHERE id=${payroll[1]} AND organization_id=${org} AND module='folha' AND employee_id=${own} AND status='active'`;
    if(!r.length)return done(404,{message:"Holerite não encontrado ou já assinado."});
    await sql`INSERT INTO document_signatures(id,organization_id,record_id,user_id,employee_id,signer_name,decision,signature_data) VALUES(${randomUUID()},${org},${payroll[1]},${user.sub},${own},${String(b.signerName).trim()},'signed',${b.signatureData})`;
    await sql`UPDATE records SET status='done' WHERE id=${payroll[1]} AND organization_id=${org}`;
    await audit(user,"sign","payroll",payroll[1],{signerName:String(b.signerName).trim()});
    return done(200,{ok:true,message:"Holerite assinado com sucesso."});
  }
  if(p==="acessos"&&m==="POST"&&admin){
    const b=await body(req);
    if(String(b.password||"").length<12)return done(400,{message:"A senha precisa de 12 caracteres ou mais."});
    const hash=await bcrypt.hash(b.password,12);
    const r=await sql`INSERT INTO users(id,organization_id,name,email,password_hash,role,employee_id) SELECT ${randomUUID()},organization_id,name,email,${hash},'employee',id FROM employees WHERE id=${b.employeeId} AND organization_id=${org} ON CONFLICT DO NOTHING RETURNING id`;
    if(!r.length)return done(409,{message:"Este colaborador ou e-mail já tem acesso."});
    await audit(user,"create","access",r[0].id);return done(201,{ok:true});
  }
  if(await modulos({p,req,user,sql,body,audit,randomUUID,admin,own,done}))return true;
  if(admin)return false;
  if(p==="leaves"&&m==="GET")return done(200,{items:await sql`SELECT start_date,end_date,days,status FROM leave_requests WHERE employee_id=${own} AND organization_id=${org} ORDER BY created_at DESC`});
  if(p==="leaves"&&m==="POST"){
    const b=await body(req);
    if(!b.startDate||!b.endDate||b.endDate<b.startDate)return done(400,{message:"Período inválido."});
    await sql`INSERT INTO leave_requests(id,organization_id,employee_id,start_date,end_date,days,requested_by) VALUES(${randomUUID()},${org},${own},${b.startDate},${b.endDate},(${b.endDate}::date-${b.startDate}::date)+1,${user.sub})`;
    return done(201,{ok:true});
  }
  return done(403,{message:"Sem permissão."});
}
