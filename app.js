const config = window.DROPIC_CONFIG;
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const items = [
  {title:"Color Theory",type:"inspiration",image:"editorial.jpg",alt:"Matching set on a sunny plaza",description:"A bold look for those who love color.",pieces:["Matching set","White boots"]},
  {title:"City Layers",type:"inspiration",image:"street.jpg",alt:"Coat in front of a city landmark",description:"Layered outerwear meets an urban editorial look.",pieces:["Coat","Crossbody Bag"]},
  {title:"Studio Essentials",type:"product",image:"clothes.jpg",alt:"Clothing and accessories arranged in a flat lay",description:"Timeless pieces for a versatile wardrobe.",pieces:["Essential Shirt"]},
  {title:"Jewel Study",type:"product",image:"jewelry.jpg",alt:"Jewelry arranged on a leaf",description:"Statement jewelry with luminous details.",pieces:["Statement Earrings"]}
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
    card.setAttribute("aria-label", item.title + " details");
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
  content.innerHTML = `<img class="detail-image" src="assets/${item.image}" alt="${item.alt}"><p class="eyebrow">DROPIC / PREVIEW</p><h2>${item.title}</h2><p>${item.description}</p><h3>Linked pieces</h3><ul>${item.pieces.map(p => `<li>${p}</li>`).join("")}</ul><div class="detail-actions"><button id="like-action" aria-pressed="${liked.has(index)}">♥ Like</button><button id="save-action" aria-pressed="${saved.has(index)}">Save</button></div><p class="notice">Example look from the Discover feed preview.</p>`;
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
  const name = field(config.legalName, "[Full legal name]");
  const address = field(config.address, "[Registered address]");
  const email = field(config.email, "[Contact email]");
  const rep = field(config.representative, "[Authorized representative]");
  const privacy = field(config.privacyContact || config.email, "[Privacy contact]");
  const draft = '<p class="notice">Draft. Complete the company details and actual data processing information and obtain legal review before publication.</p>';
  const pages = {
    imprint: `<h2>Legal Notice</h2>${draft}<h3>Website operator</h3><p>${name}<br>${address}</p><h3>Representative</h3><p>${rep}</p><h3>Contact</h3><p>${email}</p><h3>Registration</h3><p>${field(config.register,"[Registration details, if applicable]")}</p>`,
    privacy: `<h2>Privacy Notice</h2>${draft}<h3>Data controller</h3><p>${name}<br>${address}<br>${privacy}</p><h3>Support enquiries</h3><p>When you submit the form, your name, email address, subject and message are stored to respond to your enquiry. Data should be deleted when no longer needed, subject to applicable retention requirements.</p><h3>Cookies and preview</h3><p>This version of the website does not set cookies. Likes in the preview are held in memory only for the current session.</p><h3>Hosting</h3><p>Technical connection data may be processed when you visit the website. Hosting provider and location: ${field(config.hostingProvider,"[Hosting provider]")} / ${field(config.hostingLocation,"[Location]")}.</p><h3>Your rights</h3><p>Depending on applicable law, you may request access, correction or deletion and lodge a complaint with the relevant data protection authority. Contact us using the details above.</p><h3>External links</h3><p>The respective provider's privacy notice applies when you open the App Store.</p>`,
    terms: `<h2>Terms of Use</h2>${draft}<h3>Scope</h3><p>This website introduces Dropic. The interactive Discover preview illustrates the app concept. The featured pieces cannot be purchased here.</p><h3>App and purchases</h3><p>The terms provided in the app and the relevant sellers' information apply to app use and purchases. Statutory consumer rights remain unaffected.</p><h3>Content</h3><p>Editorial content and brand identifiers may be protected by copyright or trademark law.</p><h3>Contact</h3><p>For questions about this website, contact the operator at ${email}.</p>`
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
  link.title = config.appStoreUrl.includes("/search?") ? "Search for Dropic in the App Store" : "Open Dropic in the App Store";
});
document.querySelector("#store-note").hidden = !config.appStoreUrl.includes("/search?");
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#navigation");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded",String(open));
  toggle.setAttribute("aria-label",open ? "Close menu" : "Open menu");
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Open menu");
}));
document.querySelector("#brand-contact").addEventListener("click", () => {
  document.querySelector('[name="subject"]').value = "Brand enquiry";
});
document.querySelector("#contact-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget, status = document.querySelector("#form-status"), submit = form.querySelector('[type="submit"]');
  const data = Object.fromEntries(new FormData(form));
  submit.disabled = true; status.textContent = "Sending message…";
  try {
    const response = await fetch("/api/contact", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    if (!response.ok) throw new Error("send");
    form.reset(); status.textContent = "Thank you! Your message has been saved.";
  } catch {
    status.textContent = "Your message could not be sent. Please try again later.";
  } finally { submit.disabled = false; }
});
document.querySelector("#year").textContent = new Date().getFullYear();
renderFeed();
