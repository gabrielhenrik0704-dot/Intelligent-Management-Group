const form = document.getElementById("loginForm");
const error = document.getElementById("loginError");
const submit = document.getElementById("loginSubmit");
const setupDetails = document.getElementById("setupDetails");
const setupForm = document.getElementById("setupForm");
const setupMsg = document.getElementById("setupMsg");
const setupSubmit = document.getElementById("setupSubmit");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  error.textContent = "";
  submit.disabled = true;
  submit.textContent = "Validando...";
  try {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
      })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || "Não foi possível entrar.");
    location.href = "/";
  } catch (x) {
    error.textContent = x.message;
  } finally {
    submit.disabled = false;
    submit.textContent = "Entrar no IMG";
  }
});

if (setupForm) {
  setupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(setupForm));
    setupSubmit.disabled = true;
    setupSubmit.textContent = "Configurando...";
    setupMsg.textContent = "";
    setupMsg.className = "login-error";
    try {
      const r = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Não foi possível criar a conta.");
      setupMsg.textContent = "Organização e administrador criados. Entre com sua senha acima.";
      setupMsg.style.color = "#067647";
      document.getElementById("email").value = data.email;
      setupForm.reset();
      if (setupDetails) setupDetails.open = false;
    } catch (x) {
      setupMsg.textContent = x.message;
      setupMsg.style.color = "#b42318";
    } finally {
      setupSubmit.disabled = false;
      setupSubmit.textContent = "Criar organização e administrador";
    }
  });
}

fetch("/api/auth/me").then((r) => {
  if (r.ok) location.replace("/");
}).catch(() => {});

if (setupDetails) {
  fetch("/api/auth/setup-status")
    .then((r) => r.json())
    .then((st) => {
      if (st.initialized) {
        setupDetails.style.display = "none";
      } else if (location.hash === "#setup") {
        setupDetails.open = true;
      }
    })
    .catch(() => {});
}
