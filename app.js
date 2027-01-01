const config = window.DROPIC_CONFIG;
document.querySelectorAll(".store-link").forEach(link => {
  link.href = config.appStoreUrl;
  link.title = config.appStoreUrl.includes("/search?") ? "Open App Store search" : "Download the app";
});
document.querySelector("#contact-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget, status = document.querySelector("#form-status"), submit = form.querySelector('[type="submit"]');
  const data = Object.fromEntries(new FormData(form));
  data.turnstileToken = data["cf-turnstile-response"] || "";
  submit.disabled = true; status.textContent = "Sending message…";
  try {
    const response = await fetch("/api/contact", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    if (!response.ok) throw new Error("send");
    form.reset();
    if (window.turnstile) window.turnstile.reset();
    status.textContent = "Thank you! Your message has been received.";
  } catch {
    status.textContent = "Your message could not be sent. Please try again later.";
  } finally { submit.disabled = false; }
});
document.querySelector("#year").textContent = new Date().getFullYear();
