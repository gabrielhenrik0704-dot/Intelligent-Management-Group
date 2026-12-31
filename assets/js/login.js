const form=document.getElementById("loginForm"),error=document.getElementById("loginError"),submit=document.getElementById("loginSubmit");
form.addEventListener("submit",async e=>{e.preventDefault();error.textContent="";submit.disabled=true;submit.textContent="Validando...";
try{const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:document.getElementById("email").value,password:document.getElementById("password").value})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Não foi possível entrar.");location.href="/";}catch(x){error.textContent=x.message;}finally{submit.disabled=false;submit.textContent="Entrar no IMG";}});
fetch("/api/auth/me").then(r=>{if(r.ok)location.replace("/")}).catch(()=>{});
