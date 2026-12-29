const config = window.DROPIC_CONFIG;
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
    privacy: `<h2>Privacy Notice</h2>${draft}<h3>Data controller</h3><p>${name}<br>${address}<br>${privacy}</p><h3>Support enquiries</h3><p>When you submit the form, your name, email address, subject and message are stored to respond to your enquiry. Data should be deleted when no longer needed, subject to applicable retention requirements.</p><h3>Cookies</h3><p>This version of the website does not set cookies.</p><h3>Hosting</h3><p>Technical connection data may be processed when you visit the website. Hosting provider and location: ${field(config.hostingProvider,"[Hosting provider]")} / ${field(config.hostingLocation,"[Location]")}.</p><h3>Your rights</h3><p>Depending on applicable law, you may request access, correction or deletion and lodge a complaint with the relevant data protection authority. Contact us using the details above.</p><h3>External links</h3><p>The respective provider's privacy notice applies when you open the App Store.</p>`,
    terms: `<h2>Terms of Use</h2>${draft}<h3>Scope</h3><p>This website introduces the app. This website provides information about the app. Purchases take place in the app.</p><h3>App and purchases</h3><p>The terms provided in the app and the relevant sellers' information apply to app use and purchases. Statutory consumer rights remain unaffected.</p><h3>Content</h3><p>Editorial content and brand identifiers may be protected by copyright or trademark law.</p><h3>Contact</h3><p>For questions about this website, contact the operator at ${email}.</p>`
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
  link.title = config.appStoreUrl.includes("/search?") ? "Open App Store search" : "Download the app";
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

// The spotlight follows the pointer only on devices with a fine pointer.
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".category").forEach(panel => {
    panel.addEventListener("pointermove", event => {
      const bounds = panel.getBoundingClientRect();
      panel.style.setProperty("--pointer-x", (event.clientX - bounds.left) + "px");
      panel.style.setProperty("--pointer-y", (event.clientY - bounds.top) + "px");
    });
  });
}
