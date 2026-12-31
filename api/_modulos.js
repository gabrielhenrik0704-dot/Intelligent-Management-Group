import { put } from "@vercel/blob";
const personal=["folha","desempenho","beneficios","treinamentos"];
const modules=[...personal,"comunicacao","recrutamento"];
export default async function modulos({p,req,user,sql,body,audit,randomUUID,admin,own,done}){
  const m=req.method, org=user.orgId;
  if(p==="audit"&&m==="GET"&&admin)return done(200,{items:await sql`SELECT a.created_at,u.name,a.action,a.entity FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id WHERE a.organization_id=${org} ORDER BY a.created_at DESC LIMIT 200`});
  const dep=p.match(/^departments\/([0-9a-f-]{36})$/i);
  if(dep&&m==="PATCH"&&admin){
    const b=await body(req); if(!b.name?.trim())return done(400,{message:"Informe o nome."});
    const r=await sql`UPDATE departments SET name=${b.name.trim()},cost_center=${b.costCenter||null} WHERE id=${dep[1]} AND organization_id=${org} RETURNING id`;
    if(!r.length)return done(404,{message:"Departamento não encontrado."});
    await audit(user,"update","department",dep[1]);return done(200,{ok:true});
  }
  const [,mod,id]=p.match(/^records\/([a-z]+)(?:\/([0-9a-f-]{36}))?$/i)||[];
  if(!modules.includes(mod)||(!admin&&mod==="recrutamento"))return false;
  if(m==="GET"&&!id)return done(200,{items:await sql`SELECT r.id,r.title,r.details,r.amount,r.status,r.file_path,r.file_name,r.file_type,e.name AS employee FROM records r LEFT JOIN employees e ON e.id=r.employee_id WHERE r.organization_id=${org} AND r.module=${mod} AND (${admin} OR r.module='comunicacao' OR r.employee_id=${own}) ORDER BY r.created_at DESC LIMIT 250`});
  if(m==="POST"&&!id&&admin){
    const b=await body(req); if(!b.title?.trim())return done(400,{message:"Informe o título."});
    let uploaded=null;if(mod==="folha"){if(!b.file?.data||!b.file?.name||!b.employeeId)return done(400,{message:"Selecione colaborador e arquivo do holerite."});const raw=Buffer.from(String(b.file.data).replace(/^data:[^;]+;base64,/,""),"base64");if(!raw.length||raw.length>3400000)return done(413,{message:"O arquivo deve ter até 3,4 MB."});uploaded=await put("img/folha/"+org+"/"+randomUUID()+"-"+String(b.file.name).replace(/[^\\w.\\-]+/g,"_"),raw,{access:"private",contentType:b.file.type||"application/octet-stream",addRandomSuffix:true});}
    let employees=[];
    if(mod==="treinamentos"){
      const ids=Array.isArray(b.employeeIds)?[...new Set(b.employeeIds)]:[];
      if(!ids.length)return done(400,{message:"Selecione pelo menos um colaborador para o treinamento."});
      employees=await sql`SELECT id,name FROM employees WHERE organization_id=${org} AND status='active' AND id=ANY(${ids}::uuid[])`;
      if(employees.length!==ids.length)return done(400,{message:"Um ou mais colaboradores selecionados não estão ativos ou não pertencem à organização."});
    }else if(personal.includes(mod)){
      const [e]=await sql`SELECT id,name FROM employees WHERE id=${b.employeeId||null} AND organization_id=${org}`;
      if(!e)return done(400,{message:"Selecione o colaborador."}); employees=[e];
    }
    let v=String(b.amount||"").trim(); if(v.includes(","))v=v.replace(/\\./g,"").replace(",",".");
    if(v&&!/^\\d{1,9}(\\.\\d{1,2})?$/.test(v))return done(400,{message:"Valor inválido."});
    const created=[];
    for(const emp of employees.length?employees:[null]){
      const newId=randomUUID();
      await sql`INSERT INTO records(id,organization_id,module,employee_id,title,details,amount,file_path,file_name,file_type) VALUES(${newId},${org},${mod},${emp?.id||null},${b.title.trim().slice(0,160)},${b.details||null},${v||null},${uploaded?.pathname||null},${uploaded?String(b.file.name).slice(0,255):null},${uploaded?(b.file.type||"application/octet-stream"):null})`;
      created.push(newId);
      if(mod==="treinamentos"){
        const recipients=await sql`SELECT id FROM users WHERE organization_id=${org} AND employee_id=${emp.id} AND active=true`;
        for(const recipient of recipients)await sql`INSERT INTO notifications(id,organization_id,user_id,title,message) VALUES(${randomUUID()},${org},${recipient.id},${("Novo treinamento: "+b.title.trim()).slice(0,160)},${"Você foi inscrito(a) no treinamento "+b.title.trim()+". "+(b.details||"Consulte os detalhes com o RH.")})`;
      }
    }
    await audit(user,"create",mod,created[0],{participants:employees.map(e=>e.id)});
    return done(201,{ok:true,participants:employees.length});
  }
  if(m==="PATCH"&&id&&(admin||mod==="treinamentos")){
    const r=await sql`UPDATE records SET status='done' WHERE id=${id} AND organization_id=${org} AND module=${mod} AND (${admin} OR employee_id=${own}) RETURNING id`;
    if(!r.length)return done(404,{message:"Registro não encontrado."});
    await audit(user,"complete",mod,id);return done(200,{ok:true});
  }
  return false;
}
