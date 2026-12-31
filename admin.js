(() => {
  const cfg = window.DROPIC_CONFIG || {};
  const login = document.querySelector("#login"), dashboard = document.querySelector("#dashboard");
  const loginForm = document.querySelector("#login-form"), loginError = document.querySelector("#login-error");
  const notice = document.querySelector("#notice"), tbody = document.querySelector("#reports-body");
  const allowedEmail = "jurihrovat@icloud.com";
  let client;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pretty = value => value ? new Date(value).toLocaleString("de-CH") : "Nicht angegeben";
  function message(error) { return error?.message || "Unbekannter Fehler"; }
  function showLogin() { login.hidden=false; dashboard.hidden=true; }
  async function showDashboard(user) {
    if ((user.email || "").toLowerCase() !== allowedEmail) {
      await client.auth.signOut(); showLogin(); loginError.textContent="Dieses Konto hat keine Admin Berechtigung."; return;
    }
    login.hidden=true; dashboard.hidden=false;
    document.querySelector("#signed-in").textContent = "Angemeldet als " + user.email;
    await loadDashboard();
  }
  async function loadDashboard() {
    notice.textContent="Daten werden geladen …";
    const {data,error}=await client.rpc("dropic_admin_overview");
    if(error){notice.textContent="Dashboard konnte nicht geladen werden: "+message(error);return;}
    document.querySelector("#users-count").textContent=data.user_count ?? "0";
    document.querySelector("#reports-count").textContent=data.report_count ?? "0";
    document.querySelector("#open-count").textContent=data.open_report_count ?? "0";
    notice.textContent="Daten erfolgreich aktualisiert.";
    const reports=data.reports || [];
    tbody.innerHTML=reports.length ? reports.map((r,i)=>{
      const id=r.id ?? r.report_id ?? "";
      const title=r.reason ?? r.type ?? r.category ?? r.title ?? "Report";
      const details=r.description ?? r.message ?? r.details ?? JSON.stringify(r);
      const created=r.created_at ?? r.inserted_at;
      const status=r.status ?? (r.resolved===true ? "erledigt" : "offen");
      return '<tr><td><div class="report-title">'+esc(title)+'</div><span class="muted">'+esc(id)+'</span></td><td>'+esc(details)+'</td><td>'+esc(pretty(created))+'</td><td><select class="status-select" data-status="'+esc(id)+'"><option value="open" '+(["open","offen","pending"].includes(String(status).toLowerCase())?"selected":"")+'>Offen</option><option value="in_review" '+(["in_review","in bearbeitung"].includes(String(status).toLowerCase())?"selected":"")+'>In Bearbeitung</option><option value="resolved" '+(["resolved","erledigt","closed"].includes(String(status).toLowerCase())?"selected":"")+'>Erledigt</option></select></td><td><button class="secondary save-status" data-id="'+esc(id)+'">Speichern</button></td></tr>';
    }).join("") : '<tr><td colspan="5">Noch keine Reports vorhanden.</td></tr>';
    tbody.querySelectorAll(".save-status").forEach(button=>button.addEventListener("click",async()=>{
      const id=button.dataset.id, status=tbody.querySelector('[data-status="'+CSS.escape(id)+'"]').value;
      button.disabled=true; notice.textContent="Status wird gespeichert …";
      const result=await client.rpc("dropic_admin_set_report_status",{p_report_id:id,p_status:status});
      button.disabled=false;
      if(result.error){notice.textContent="Status konnte nicht gespeichert werden: "+message(result.error);return;}
      await loadDashboard();
    }));
  }
  loginForm.addEventListener("submit",async event=>{
    event.preventDefault();loginError.textContent="";
    if(!client){loginError.textContent="Supabase ist noch nicht konfiguriert. Bitte Projekt URL und anon key in config.js hinterlegen.";return;}
    const button=loginForm.querySelector("button");button.disabled=true;
    const {data,error}=await client.auth.signInWithPassword({email:document.querySelector("#email").value.trim(),password:document.querySelector("#password").value});
    button.disabled=false;
    if(error){loginError.textContent="Anmeldung fehlgeschlagen. E Mail oder Passwort prüfen.";return;}
    await showDashboard(data.user);
  });
  document.querySelector("#logout").addEventListener("click",async()=>{await client.auth.signOut();showLogin();});
  document.querySelector("#refresh").addEventListener("click",loadDashboard);
  document.querySelector("#email").value=allowedEmail;
  if(!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey){showLogin();loginError.textContent="Supabase Konfiguration fehlt noch in config.js.";return;}
  client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
  client.auth.getSession().then(({data})=>{if(data.session)showDashboard(data.session.user);});
  client.auth.onAuthStateChange((_event,session)=>{if(!session)showLogin();});
})();