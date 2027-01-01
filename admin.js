(() => {
  const cfg = window.DROPIC_CONFIG || {};
  const login = document.querySelector("#login"), dashboard = document.querySelector("#dashboard");
  const loginForm = document.querySelector("#login-form"), loginError = document.querySelector("#login-error");
  const mfaForm = document.querySelector("#mfa-form"), mfaSetup = document.querySelector("#mfa-setup"), otp = document.querySelector("#otp");
  const notice = document.querySelector("#notice"), tbody = document.querySelector("#reports-body");
  const shopsList = document.querySelector("#shops-list"), shopsNotice = document.querySelector("#shops-notice"), shopsCount = document.querySelector("#shops-count");
  let client;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pretty = value => value ? new Date(value).toLocaleString("de-CH") : "Nicht angegeben";
  function message(error) { return error?.message || "Unbekannter Fehler"; }
  let timer;
  // Second sign-in step: the authenticator to check and whether it was just set up.
  let pending = null;
  async function logout() {
    showLogin();
    try { await client.auth.signOut({scope:"local"}); } finally { location.replace(location.pathname); }
  }
  function resetTimer() {
    clearTimeout(timer);
    if (!dashboard.hidden || !mfaForm.hidden) timer = setTimeout(logout, 15 * 60 * 1000);
  }
  for (const event of ["pointerdown","keydown"]) document.addEventListener(event, resetTimer);
  function showLogin() {
    clearTimeout(timer);
    loginForm.reset(); loginForm.hidden=false;
    pending=null; mfaForm.reset(); mfaForm.hidden=mfaSetup.hidden=true;
    document.querySelector("#mfa-qr").removeAttribute("src");
    document.querySelector("#mfa-secret").textContent="";
    tbody.replaceChildren();
    document.querySelector("#signed-in").textContent = "";
    login.hidden=false; dashboard.hidden=true; shopsList.replaceChildren(); clearChats(); }
  async function showDashboard(user) {
    mfaForm.hidden=mfaSetup.hidden=true; pending=null;
    document.querySelector("#mfa-qr").removeAttribute("src");
    document.querySelector("#mfa-secret").textContent="";
    login.hidden=true; dashboard.hidden=false; resetTimer();
    document.querySelector("#signed-in").textContent = "Angemeldet als " + user.email;
    await Promise.all([loadDashboard(), loadShops(), loadChats()]);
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
  // Chat reports. The list has no message text, a report is opened one at a time and logged by the database.
  const $ = selector => document.querySelector(selector);
  const chatsNotice = $("#chats-notice"), chatDetail = $("#chat-detail"), chatLog = $("#chat-log");
  const reasons = {harassment:"Beleidigung oder Belästigung",scam:"Betrug oder Scam",threat:"Drohung",spam:"Spam",offensive:"Unangemessene Inhalte",other:"Sonstiges",fake:"Fälschung",illegal:"Illegal"};
  const statusNames = {open:"Neu",in_progress:"In Bearbeitung",done:"Abgeschlossen"};
  const actionNames = {view:"Angesehen",review:"Zur weiteren Prüfung markiert",dismiss:"Als unbegründet geschlossen",warn:"Verwarnt",chat_lock:"Chat gesperrt",chat_unlock:"Chat entsperrt",suspend:"Konto vorübergehend gesperrt",ban:"Konto dauerhaft gesperrt",lift:"Kontosperre aufgehoben",status:"Status geändert"};
  const filters = [["urgent","Dringend",r=>r.urgent],["open","Neu",r=>r.status==="open"],["in_progress","In Bearbeitung",r=>r.status==="in_progress"],["done","Abgeschlossen",r=>r.status==="done"],["all","Alle",()=>true]];
  // The app is in English, so these texts are as well. They can be changed before sending.
  const templates = {
    warn:"One of your messages broke our rules. Please stay respectful. Further violations can lead to a suspension.",
    chat_lock:"We paused this chat because a message broke our rules.",
    suspend:"We suspended your account because your messages broke our rules.",
    ban:"We banned your account because of a serious violation of our rules."
  };
  const moderateErrors = {
    "Not authorized":"Dieses Konto hat keine Admin Berechtigung.","Note required":"Bitte einen internen Grund schreiben.","Message required":"Bitte eine Nachricht an die Person schreiben.",
    "Days required":"Bitte 1 bis 365 Tage eingeben.","Confirmation required":"Bitte SPERREN eintippen.","Own account":"Du kannst dein eigenes Konto nicht moderieren.",
    "Account is gone":"Dieses Konto wurde gelöscht.","Chat is gone":"Dieser Chat existiert nicht mehr.","Report is closed":"Diese Meldung ist schon abgeschlossen.","Nothing to lift":"Es gibt keine Sperre, die aufgehoben werden kann."
  };
  let chatReports = [], chatFilter = "all";
  function clearChats(){chatReports=[];closeChat();$("#chats-list").replaceChildren();$("#chat-filters").replaceChildren();$("#log-body").replaceChildren();chatLog.open=false;}
  function closeChat(){chatDetail.hidden=true;chatDetail.replaceChildren();delete chatDetail.dataset.report;}
  async function loadChats() {
    chatsNotice.textContent="Meldungen werden geladen …";
    const {data,error}=await client.rpc("dropic_admin_chat_reports");
    if(error){chatsNotice.textContent="Meldungen konnten nicht geladen werden: "+message(error);return;}
    chatReports=data;chatsNotice.textContent="";renderChats();
    if(chatLog.open)await loadLog();
  }
  function renderChats() {
    $("#chat-filters").innerHTML=filters.map(([key,label,test])=>'<button class="'+(key===chatFilter?"":"secondary")+'" data-filter="'+key+'" aria-pressed="'+(key===chatFilter)+'">'+label+' ('+chatReports.filter(test).length+')</button>').join("");
    const rows=chatReports.filter(filters.find(f=>f[0]===chatFilter)[2]);
    $("#chats-list").innerHTML=rows.length ? rows.map(r=>'<article class="chat-report"><div><strong>'+(r.urgent?'<span class="urgent">Dringend</span> ':"")+esc(reasons[r.reason] || r.reason)+'</strong><span class="muted">#'+esc(r.id)+' · '+esc(pretty(r.created_at))+' · Bestellung #'+esc(r.order_ref || "gelöscht")+' · Shop '+esc(r.brand || "gelöscht")+'</span><span class="muted">Gemeldet: '+esc(r.reported || "Konto gelöscht")+' ('+(r.from_buyer?"Shop":"Kundschaft")+')</span></div><span class="status">'+esc(statusNames[r.status])+(r.flagged?" · markiert":"")+'</span><button class="secondary" data-open="'+esc(r.id)+'">Öffnen</button></article>').join("") : '<p class="muted">Keine Meldungen in dieser Ansicht.</p>';
  }
  async function openChat(id) {
    chatsNotice.textContent="Meldung wird geöffnet …";
    const {data:r,error}=await client.rpc("dropic_admin_open_chat_report",{p_report:Number(id)});
    if(error){chatsNotice.textContent="Meldung konnte nicht geöffnet werden: "+message(error);return;}
    const locked=r.chat_locked_until, stop=r.restriction, open=r.status!=="done";
    const side=shop=>shop ? "Shop" : "Kundschaft";
    const options=[
      open && ["dismiss","Als unbegründet schliessen"], open && ["review","Zur weiteren Prüfung markieren"],
      r.reported_exists && ["warn","Person verwarnen"], r.order_ref && ["chat_lock","Chat vorübergehend sperren"],
      r.reported_exists && ["suspend","Konto vorübergehend sperren"], r.reported_exists && ["ban","Konto dauerhaft sperren"],
      locked && ["chat_unlock","Chat wieder öffnen"], stop && ["lift","Kontosperre aufheben"]
    ].filter(Boolean);
    chatDetail.dataset.report=r.id;
    chatDetail.dataset.reported=r.reported || "";
    chatDetail.innerHTML='<div class="section-head"><h3>Meldung #'+esc(r.id)+': '+esc(reasons[r.reason] || r.reason)+'</h3><button class="secondary" data-close>Schliessen</button></div><dl>'
      +field("Status",statusNames[r.status]+(r.flagged?" (markiert)":""))
      +field("Ergebnis",r.outcome==="action"?"Massnahme ergriffen":r.outcome==="no_violation"?"Kein Verstoss":"Noch offen")
      +field("Gemeldete Person",(r.reported || "Konto gelöscht")+" ("+side(r.reported_is_shop)+")")
      +field("Gemeldet von",(r.reporter || "Konto gelöscht")+" ("+side(!r.reported_is_shop)+")")
      +field("Shop",r.brand)+field("Bestellung",r.order_ref && "#"+r.order_ref+" vom "+pretty(r.ordered_at))
      +field("Gemeldet am",pretty(r.created_at))+field("Beschreibung",r.note)
      +(locked?field("Chat gesperrt bis",pretty(locked)):"")
      +(stop?field("Konto",stop.permanent?"Dauerhaft gesperrt":"Gesperrt bis "+pretty(stop.until)):"")+'</dl><h4>Nachrichten</h4>'
      +(r.messages ? '<ol class="evidence">'+r.messages.map(m=>'<li class="'+(m.reported?"reported":"")+'"><span class="muted">'+side(m.from_shop)+' · '+esc(pretty(m.at))+(m.reported?" · GEMELDET":"")+'</span><p>'+(m.deleted?"<em>Zurückgenommen</em>":esc(m.body))+'</p></li>').join("")+'</ol>' : '<p class="muted">Der Inhalt wurde nach Ablauf der Frist gelöscht.</p>')
      +'<h4>Weitere Meldungen zu dieser Person ('+r.other_reports.length+')</h4>'
      +(r.other_reports.length ? '<ul class="plain">'+r.other_reports.map(o=>'<li>#'+esc(o.id)+' · '+esc(reasons[o.reason] || o.reason)+' · '+esc(statusNames[o.status])+(o.outcome==="action"?", Massnahme":o.outcome==="no_violation"?", kein Verstoss":"")+' · '+esc(pretty(o.created_at))+'</li>').join("")+'</ul>' : '<p class="muted">Keine.</p>')
      +'<h4>Verlauf</h4><ul class="plain">'+r.actions.map(a=>'<li>'+esc(pretty(a.created_at))+' · <strong>'+esc(actionNames[a.action])+'</strong>'+(a.until?" bis "+esc(pretty(a.until)):"")+' · '+esc(a.moderator)+(a.report_id!==r.id?" · Meldung #"+esc(a.report_id ?? "gelöscht"):"")+(a.note?'<br>Grund: '+esc(a.note):"")+(a.message?'<br>Nachricht: '+esc(a.message):"")+(["warn","chat_lock","suspend","ban"].includes(a.action)?'<br>'+(a.acknowledged_at?"Von der Person bestätigt am "+esc(pretty(a.acknowledged_at)):"Von der Person noch nicht bestätigt"):"")+'</li>').join("")+'</ul>'
      +(options.length ? '<h4>Entscheid</h4><form id="moderate-form"><label>Aktion<select name="action" required><option value="">Bitte wählen</option>'+options.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join("")+'</select></label>'
      +'<label data-for="days" hidden>Dauer in Tagen<input name="days" type="number" min="1" max="365" value="7"></label>'
      +'<label data-for="message" hidden>Nachricht an die Person (Englisch, erscheint in der App)<textarea name="message" maxlength="500"></textarea></label>'
      +'<label>Interner Grund (sieht nur das Moderationsteam)<textarea name="note" maxlength="1000" required></textarea></label>'
      +'<div class="danger" data-for="confirm" hidden><strong>Achtung: Diese Sperre hat kein Ende.</strong><p>Die Person kann DROPIC nicht mehr benutzen. Ein Shop verschwindet mit allen Produkten aus der App. Prüfe zuerst, ob eine vorübergehende Sperre reicht.</p><label>Zum Bestätigen SPERREN eintippen<input name="confirm" autocomplete="off"></label></div>'
      +'<div class="shop-actions"><button type="submit">Entscheid speichern</button></div><p class="error" role="alert"></p></form>' : "");
    chatDetail.hidden=false;chatDetail.focus();chatDetail.scrollIntoView({block:"start"});
    await loadChats();
  }
  async function moderate(form) {
    const f=form.elements, action=f.action.value, problem=form.querySelector(".error"), button=form.querySelector("button"), id=Number(chatDetail.dataset.report);
    problem.textContent="";
    const who=chatDetail.dataset.reported || "dieser Person";
    const ask={warn:who+" verwarnen?",chat_lock:"Diesen Chat für "+f.days.value+" Tage sperren?",suspend:who+" für "+f.days.value+" Tage sperren?",ban:"LETZTE WARNUNG: "+who+" DAUERHAFT von DROPIC sperren?"}[action];
    if(action==="ban" && f.confirm.value!=="SPERREN"){problem.textContent=moderateErrors["Confirmation required"];f.confirm.focus();return;}
    if(ask && !confirm(ask))return;
    button.disabled=true;
    const timed=action==="chat_lock" || action==="suspend";
    const {error}=await client.rpc("dropic_admin_moderate",{p_report:id,p_action:action,p_note:f.note.value,p_message:templates[action]?f.message.value:"",p_days:timed?Number(f.days.value):null,p_confirm:action==="ban"?f.confirm.value:""});
    button.disabled=false;
    if(error){problem.textContent=moderateErrors[error.message] || message(error);return;}
    closeChat();await loadChats();
    chatsNotice.textContent="Meldung #"+id+": "+actionNames[action]+".";
    $("#chats-list").scrollIntoView({block:"nearest"});
  }
  async function loadLog() {
    const {data,error}=await client.rpc("dropic_admin_moderation_log");
    $("#log-body").innerHTML=error ? '<tr><td colspan="5">'+esc(message(error))+'</td></tr>' : data.map(a=>'<tr><td>'+esc(pretty(a.created_at))+'</td><td>'+esc(actionNames[a.action])+(a.until?" bis "+esc(pretty(a.until)):"")+'</td><td>#'+esc(a.report_id ?? "gelöscht")+'</td><td>'+esc(a.note)+'</td><td>'+esc(a.moderator)+'</td></tr>').join("") || '<tr><td colspan="5">Noch keine Einträge.</td></tr>';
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
    const password = document.querySelector("#password");
    const credentials = { email: document.querySelector("#email").value.trim(), password: password.value };
    password.value = "";
    try {
      const {data,error} = await client.auth.signInWithPassword(credentials);
      if (error) throw error;
      await askForCode(data.user);
    } catch {
      await cancelLogin("Anmeldung fehlgeschlagen. E Mail und Passwort prüfen.");
    } finally {
      button.disabled=false;
    }
  });
  async function cancelLogin(text) {
    showLogin();
    loginError.textContent=text;
    await client.auth.signOut({scope:"local"});
  }
  async function askForCode(user) {
    const factors = await client.auth.mfa.listFactors();
    if (factors.error) throw factors.error;
    const totp = factors.data.all.filter(f => f.factor_type === "totp");
    const factor = totp.find(f => f.status === "verified");
    if (factor) pending = {user, factorId:factor.id, isNew:false};
    else {
      // Setups that were started but never confirmed cannot be shown again.
      for (const old of totp) {
        const removed = await client.auth.mfa.unenroll({factorId:old.id});
        if (removed.error) throw removed.error;
      }
      const {data,error} = await client.auth.mfa.enroll({factorType:"totp",issuer:"DROPIC Admin",friendlyName:"DROPIC Admin"});
      if (error) throw error;
      pending = {user, factorId:data.id, isNew:true};
      const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/,"");
      document.querySelector("#mfa-qr").src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      document.querySelector("#mfa-secret").textContent = data.totp.secret;
    }
    mfaSetup.hidden = !pending.isNew;
    loginForm.hidden=true; mfaForm.hidden=false; resetTimer(); otp.focus();
  }
  mfaForm.addEventListener("submit",async event=>{
    event.preventDefault();loginError.textContent="";
    if (!pending) return;
    const {user,factorId,isNew} = pending, code = otp.value;
    const button=mfaForm.querySelector("button");button.disabled=true;
    otp.value="";
    try {
      const verified = await client.auth.mfa.challengeAndVerify({factorId, code});
      if (verified.error) {
        loginError.textContent = verified.error.code === "mfa_verification_failed"
          ? "Der Code stimmt nicht. Bitte den aktuellen Code aus der App eingeben."
          : "Der Code konnte nicht geprüft werden. Bitte nochmals versuchen.";
        otp.focus();
        return;
      }
      const access = await client.rpc("dropic_is_admin");
      if (access.error) { await cancelLogin("Der Zugang konnte nicht geprüft werden. Bitte nochmals anmelden."); return; }
      if (access.data !== true) {
        // Leave no authenticator on a normal account: it would block password changes in the app.
        if (isNew) await client.auth.mfa.unenroll({factorId});
        await cancelLogin("Dieses Konto hat keine Admin Berechtigung.");
        return;
      }
      await showDashboard(user);
    } catch {
      await cancelLogin("Anmeldung fehlgeschlagen. Bitte nochmals versuchen.");
    } finally {
      button.disabled=false;
    }
  });
  document.querySelector("#mfa-cancel").addEventListener("click",logout);
  document.querySelector("#logout").addEventListener("click",logout);
  document.querySelector("#refresh").addEventListener("click",loadDashboard);
  document.querySelector("#refresh-shops").addEventListener("click",loadShops);
  shopsList.addEventListener("click",event=>{const button=event.target.closest("[data-review]");if(button)reviewShop(button);});
  $("#refresh-chats").addEventListener("click",loadChats);
  $("#chat-filters").addEventListener("click",event=>{const b=event.target.closest("[data-filter]");if(b){chatFilter=b.dataset.filter;renderChats();}});
  $("#chats-list").addEventListener("click",event=>{const b=event.target.closest("[data-open]");if(b)openChat(b.dataset.open);});
  chatDetail.addEventListener("click",event=>{if(event.target.closest("[data-close]"))closeChat();});
  chatDetail.addEventListener("submit",event=>{event.preventDefault();moderate(event.target);});
  chatDetail.addEventListener("change",event=>{
    if(event.target.name!=="action")return;
    const action=event.target.value, form=event.target.form, show=(name,on)=>{form.querySelector('[data-for="'+name+'"]').hidden=!on;};
    show("days",action==="chat_lock" || action==="suspend");show("message",!!templates[action]);show("confirm",action==="ban");
    form.elements.message.value=templates[action] || "";
  });
  chatLog.addEventListener("toggle",()=>{if(chatLog.open)loadLog();});
  if(!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey){showLogin();loginError.textContent="Supabase Konfiguration fehlt noch in config.js.";return;}
  // Remove the legacy persistent dashboard session when switching to memory-only auth.
  localStorage.removeItem("sb-" + new URL(cfg.supabaseUrl).hostname.split(".")[0] + "-auth-token");
  client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey, {auth:{persistSession:false,detectSessionInUrl:false}});
  client.auth.onAuthStateChange((_event,session)=>{if(!session)showLogin();});
})();
