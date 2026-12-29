const config = window.DROPIC_CONFIG;
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const items = [
  {title:"Color Theory",type:"inspiration",image:"editorial.jpg",alt:"Gelbes Outfit auf einem sonnigen Platz",description:"Ein leuchtender Look für alle, die Farbe lieben.",pieces:["Gelbes Set","Weiße Boots"]},
  {title:"City Layers",type:"inspiration",image:"street.jpg",alt:"Blauer Mantel vor einer Stadtfassade",description:"Lagen in Blau treffen auf einen urbanen Editorial-Look.",pieces:["Blauer Mantel","Crossbody Bag"]},
  {title:"Studio Essentials",type:"product",image:"clothes.jpg",alt:"Kleidung und Accessoires als Flatlay",description:"Zeitlose Pieces für einen vielseitigen Kleiderschrank.",pieces:["Essential Shirt"]},
  {title:"Jewel Study",type:"product",image:"jewelry.jpg",alt:"Schmuck auf einem grünen Blatt",description:"Statement-Schmuck mit glänzenden Details.",pieces:["Statement Earrings"]}
];
const liked = new Set(), saved = new Set();
let activeFilter = "all";
const feed = document.querySelector("#feed");
function renderFeed() {
  feed.innerHTML = "";
  items.forEach((item, index) => {
    if (activeFilter !== "all" && activeFilter !== item.type) return;
    const card = document.createElement("button");
    card.className = "feed-card";
    card.type = "button";
    card.setAttribute("aria-label", item.title + " ansehen");
    card.innerHTML = `<img src="assets/${item.image}" alt="" loading="lazy"><span class="card-tag">${item.type === "product" ? "Product" : "Inspo"}</span><span class="card-heart">${liked.has(index) ? "♥" : icon("heart")}</span><span class="card-caption">${item.title}</span>`;
    card.addEventListener("click", () => showDetail(index));
    feed.append(card);
  });
}
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(b => {
    const active = b === button;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  });
  renderFeed();
}));
const detail = document.querySelector("#detail-dialog");
function showDetail(index) {
  const item = items[index];
  const content = document.querySelector("#detail-content");
  content.innerHTML = `<img class="detail-image" src="assets/${item.image}" alt="${item.alt}"><p class="eyebrow">DROPIC / VORSCHAU</p><h2>${item.title}</h2><p>${item.description}</p><h3>Verknüpfte Pieces</h3><ul>${item.pieces.map(p => `<li>${p}</li>`).join("")}</ul><div class="detail-actions"><button id="like-action" aria-pressed="${liked.has(index)}">♥ Liken</button><button id="save-action" aria-pressed="${saved.has(index)}">Merken</button></div><p class="notice">Beispiel-Look zur Vorschau des Discover-Feeds.</p>`;
  for (const [id, collection] of [["like-action",liked],["save-action",saved]]) {
    content.querySelector("#"+id).addEventListener("click", e => {
      if (collection.has(index)) collection.delete(index); else collection.add(index);
      e.currentTarget.setAttribute("aria-pressed", String(collection.has(index)));
      renderFeed();
    });
  }
  if (!detail.open) detail.showModal();
}
const legal = document.querySelector("#legal-dialog");
const escapeText = value => String(value || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const field = (value, fallback) => escapeText(value || fallback);
function showLegal(kind) {
  const name = field(config.legalName, "[Vollständiger rechtlicher Name]");
  const address = field(config.address, "[Ladungsfähige Anschrift]");
  const email = field(config.email, "[Kontakt-E-Mail]");
  const rep = field(config.representative, "[Vertretungsberechtigte Person]");
  const privacy = field(config.privacyContact || config.email, "[Datenschutzkontakt]");
  const draft = '<p class="notice">Entwurf. Unternehmensangaben und tatsächliche Datenverarbeitung vor Veröffentlichung ergänzen und rechtlich prüfen lassen.</p>';
  const pages = {
    imprint: `<h2>Impressum</h2>${draft}<h3>Betreiber</h3><p>${name}<br>${address}</p><h3>Vertretung</h3><p>${rep}</p><h3>Kontakt</h3><p>${email}</p><h3>Register</h3><p>${field(config.register,"[Registerangaben, falls erforderlich]")}</p>`,
    privacy: `<h2>Datenschutz</h2>${draft}<h3>Verantwortliche Stelle</h3><p>${name}<br>${address}<br>${privacy}</p><h3>Kontaktanfragen</h3><p>Wenn du das Formular absendest, werden Name, E-Mail-Adresse, Betreff und Nachricht zur Bearbeitung deiner Anfrage gespeichert. Die Daten werden gelöscht, sobald sie für diesen Zweck nicht mehr erforderlich sind und keine Aufbewahrungspflicht besteht.</p><h3>Cookies und Vorschau</h3><p>Diese Website setzt in der vorliegenden Version keine Cookies und speichert Likes in der Vorschau nur für die laufende Sitzung im Arbeitsspeicher.</p><h3>Hosting</h3><p>Beim Aufruf der Website können technische Verbindungsdaten verarbeitet werden. Anbieter und Standort müssen vor dem Launch ergänzt werden. Aktueller Eintrag: ${field(config.hostingProvider,"[Hosting-Anbieter]")} / ${field(config.hostingLocation,"[Standort]")}.</p><h3>Deine Rechte</h3><p>Je nach anwendbarem Recht kannst du Auskunft, Berichtigung oder Löschung verlangen und dich bei der zuständigen Datenschutzbehörde beschweren. Wende dich dafür an den oben genannten Kontakt.</p><h3>Externe Links</h3><p>Beim Öffnen des App Stores gelten die Datenschutzhinweise des jeweiligen Anbieters.</p>`,
    terms: `<h2>Nutzungsbedingungen</h2>${draft}<h3>Geltungsbereich</h3><p>Diese Website stellt Dropic vor. Die interaktive Discover-Vorschau dient der Illustration des App-Konzepts. Die dargestellten Pieces können hier nicht gekauft werden.</p><h3>App und Käufe</h3><p>Für die Nutzung der App und für Käufe sind die dort bereitgestellten Bedingungen und die Angaben der jeweiligen Verkäufer maßgeblich. Gesetzliche Verbraucherrechte bleiben unberührt.</p><h3>Inhalte</h3><p>Die redaktionellen Inhalte und Markenkennzeichen können urheber- oder kennzeichenrechtlich geschützt sein.</p><h3>Kontakt</h3><p>Bei Fragen zu dieser Website erreichst du den Betreiber unter ${email}.</p>`
  };
  document.querySelector("#legal-content").innerHTML = pages[kind];
  legal.showModal();
}
document.querySelectorAll("[data-legal]").forEach(button => button.addEventListener("click", () => showLegal(button.dataset.legal)));
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
});
document.querySelectorAll(".store-link").forEach(link => {
  link.href = config.appStoreUrl;
  link.title = config.appStoreUrl.includes("/search?") ? "Dropic im App Store suchen" : "Dropic im App Store öffnen";
});
document.querySelector("#store-note").hidden = !config.appStoreUrl.includes("/search?");
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#navigation");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded",String(open));
  toggle.setAttribute("aria-label",open ? "Menü schließen" : "Menü öffnen");
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Menü öffnen");
}));
document.querySelector("#brand-contact").addEventListener("click", () => {
  document.querySelector('[name="subject"]').value = "Brand anmelden";
});
document.querySelector("#contact-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget, status = document.querySelector("#form-status"), submit = form.querySelector('[type="submit"]');
  const data = Object.fromEntries(new FormData(form));
  submit.disabled = true; status.textContent = "Nachricht wird gesendet …";
  try {
    const response = await fetch("/api/contact", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    if (!response.ok) throw new Error("send");
    form.reset(); status.textContent = "Danke! Deine Nachricht wurde gespeichert.";
  } catch {
    status.textContent = "Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später erneut.";
  } finally { submit.disabled = false; }
});
document.querySelector("#year").textContent = new Date().getFullYear();
renderFeed();
