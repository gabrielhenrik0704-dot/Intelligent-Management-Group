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
  if(m==="GET"&&!id)return done(200,{items:await sql`SELECT r.id,r.title,r.details,r.amount,r.status,e.name AS employee FROM records r LEFT JOIN employees e ON e.id=r.employee_id WHERE r.organization_id=${org} AND r.module=${mod} AND (${admin} OR r.module='comunicacao' OR r.employee_id=${own}) ORDER BY r.created_at DESC LIMIT 250`});
  if(m==="POST"&&!id&&admin){
    const b=await body(req); if(!b.title?.trim())return done(400,{message:"Informe o título."});
    let emp=null;
    if(personal.includes(mod)){
      const [e]=await sql`SELECT id FROM employees WHERE id=${b.employeeId||null} AND organization_id=${org}`;
      if(!e)return done(400,{message:"Selecione o colaborador."}); emp=e.id;
    }
    let v=String(b.amount||"").trim(); if(v.includes(","))v=v.replace(/\./g,"").replace(",",".");
    if(v&&!/^\d{1,9}(\.\d{1,2})?$/.test(v))return done(400,{message:"Valor inválido."});
    const newId=randomUUID();
    await sql`INSERT INTO records(id,organization_id,module,employee_id,title,details,amount) VALUES(${newId},${org},${mod},${emp},${b.title.trim().slice(0,160)},${b.details||null},${v||null})`;
    await audit(user,"create",mod,newId);return done(201,{ok:true});
  }
  if(m==="PATCH"&&id&&(admin||mod==="treinamentos")){
    const r=await sql`UPDATE records SET status='done' WHERE id=${id} AND organization_id=${org} AND module=${mod} AND (${admin} OR employee_id=${own}) RETURNING id`;
    if(!r.length)return done(404,{message:"Registro não encontrado."});
    await audit(user,"complete",mod,id);return done(200,{ok:true});
  }
  return false;
}
