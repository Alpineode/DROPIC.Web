(() => {
  const cfg = window.DROPIC_CONFIG || {};
  const login = document.querySelector("#login"), dashboard = document.querySelector("#dashboard");
  const loginForm = document.querySelector("#login-form"), loginError = document.querySelector("#login-error");
  const notice = document.querySelector("#notice"), tbody = document.querySelector("#reports-body");
  const allowedEmail = "jurihrovat@icloud.com";
  const shopsList = document.querySelector("#shops-list"), shopsNotice = document.querySelector("#shops-notice"), shopsCount = document.querySelector("#shops-count");
  let client;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pretty = value => value ? new Date(value).toLocaleString("de-CH") : "Nicht angegeben";
  function message(error) { return error?.message || "Unbekannter Fehler"; }
  function showLogin() { login.hidden=false; dashboard.hidden=true; shopsList.replaceChildren(); }
  async function showDashboard(user) {
    if ((user.email || "").toLowerCase() !== allowedEmail) {
      await client.auth.signOut(); showLogin(); loginError.textContent="Dieses Konto hat keine Admin Berechtigung."; return;
    }
    login.hidden=true; dashboard.hidden=false;
    document.querySelector("#signed-in").textContent = "Angemeldet als " + user.email;
    await Promise.all([loadDashboard(), loadShops()]);
  }
  const reviewErrors = {
    "Shop is not waiting for review": "Dieser Shop wurde schon geprüft oder zurückgezogen.",
    "Note required": "Bitte zuerst schreiben, was geändert werden muss.",
    "Not authorized": "Dieses Konto hat keine Admin Berechtigung."
  };
  const field = (label, value) => '<div><dt>'+label+'</dt><dd>'+esc(value || "Nicht angegeben")+'</dd></div>';
  function shopCard(s) {
    // Only pictures from our own storage are loaded.
    const logo = String(s.logo_url || "").startsWith(cfg.supabaseUrl + "/storage/") ? '<img src="'+esc(s.logo_url)+'" alt="">' : "";
    const shipping = s.shipping_minor == null ? "" : (s.shipping_minor / 100).toFixed(2) + " " + (s.currency || "");
    return '<article class="shop" data-shop="'+esc(s.brand_id)+'"><div class="shop-head">'+logo+'<div><h3>'+esc(s.shop_name)+'</h3><span class="muted">Eingereicht am '+esc(pretty(s.submitted_at))+'</span></div></div>'
      +'<p class="shop-text">'+esc(s.description)+'</p><dl>'
      +field("Verkäufer", s.business_type === "company" ? "Firma" : "Privatperson")
      +field("Rechtlicher Name", s.legal_name)
      +field("Steuernummer", s.tax_id)
      +field("Adresse", s.street+", "+s.postal_code+" "+s.city+", "+s.country)
      +field("Kontakt E Mail", s.contact_email)
      +field("Login E Mail", s.account_email)
      +field("Telefon", s.contact_phone)
      +field("Kontoinhaber", s.account_holder)
      +field("IBAN", s.iban_last4 && "endet auf "+s.iban_last4)
      +field("Versandkosten", shipping)
      +'</dl><label>Nachricht an den Shop (nur beim Zurückweisen, erscheint in der App)<textarea maxlength="500" placeholder="Please check your address."></textarea></label>'
      +'<div class="shop-actions"><button data-review="approve">Freigeben</button><button data-review="reject" class="secondary">Zurückweisen</button></div><p class="error" role="alert"></p></article>';
  }
  async function loadShops() {
    shopsNotice.textContent="Shops werden geladen …";
    const {data,error}=await client.rpc("dropic_admin_pending_shops");
    if(error){shopsCount.textContent="–";shopsNotice.textContent="Shops konnten nicht geladen werden: "+message(error);return;}
    shopsCount.textContent=data.length;
    shopsNotice.textContent=data.length ? "" : "Im Moment wartet kein Shop auf die Prüfung.";
    shopsList.innerHTML=data.map(shopCard).join("");
  }
  async function reviewShop(button) {
    const card=button.closest(".shop"), name=card.querySelector("h3").textContent, approve=button.dataset.review==="approve";
    const note=card.querySelector("textarea").value.trim(), problem=card.querySelector(".error");
    problem.textContent="";
    if(!approve && !note){problem.textContent=reviewErrors["Note required"];card.querySelector("textarea").focus();return;}
    if(!confirm(approve ? name+" freigeben? Der Shop ist danach für alle sichtbar." : name+" mit dieser Nachricht zurückweisen?"))return;
    const buttons=card.querySelectorAll("button");
    buttons.forEach(b=>b.disabled=true);
    const {error}=await client.rpc("dropic_admin_review_shop",{p_brand_id:card.dataset.shop,p_approve:approve,p_note:note});
    if(error){buttons.forEach(b=>b.disabled=false);problem.textContent=reviewErrors[error.message] || message(error);return;}
    // Only this card goes away, so notes typed for other shops stay.
    card.remove();
    shopsCount.textContent=shopsList.children.length;
    shopsNotice.textContent=name+(approve ? " ist freigegeben." : " wurde zurückgewiesen.");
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
      const title=r.reason ?? "Report";
      const details=r.note ?? "Keine weiteren Angaben";
      const created=r.created_at;
      const status=r.status ?? "open";
      const shop=r.shop_name ?? r.target_name ?? r.target_id ?? "Unbekannt";
      const email=r.reporter_email ?? "Nicht verfügbar";
      return '<tr><td><div class="report-title">'+esc(title)+'</div><span class="muted">#'+esc(id)+' · '+esc(r.kind ?? "")+'</span></td><td>'+esc(shop)+'</td><td>'+esc(email)+'</td><td>'+esc(details)+'</td><td>'+esc(pretty(created))+'</td><td><select class="status-select" data-status="'+esc(id)+'"><option value="open" '+(status==="open"?"selected":"")+' >Offen</option><option value="in_progress" '+(status==="in_progress"?"selected":"")+' >In Bearbeitung</option><option value="done" '+(status==="done"?"selected":"")+' >Erledigt</option></select></td><td><button class="secondary save-status" data-id="'+esc(id)+'">Speichern</button></td></tr>';
    }).join("") : '<tr><td colspan="7">Noch keine Reports vorhanden.</td></tr>';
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
  document.querySelector("#refresh-shops").addEventListener("click",loadShops);
  shopsList.addEventListener("click",event=>{const button=event.target.closest("[data-review]");if(button)reviewShop(button);});
  document.querySelector("#email").value=allowedEmail;
  if(!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey){showLogin();loginError.textContent="Supabase Konfiguration fehlt noch in config.js.";return;}
  client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
  client.auth.getSession().then(({data})=>{if(data.session)showDashboard(data.session.user);});
  client.auth.onAuthStateChange((_event,session)=>{if(!session)showLogin();});
})();