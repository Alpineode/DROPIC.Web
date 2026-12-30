export default async function contact(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ok: false});
  }

  let data;
  try {
    data = request.body;
    if (typeof data === "string") data = JSON.parse(data);
  } catch {
    return response.status(400).json({ok: false});
  }
  if (!data || typeof data !== "object") return response.status(400).json({ok: false});

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();
  const message = String(data.message || "").trim();
  const subject = String(data.subject || "");
  if (!name || name.length > 120 || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !message || message.length > 5000 || !data.consent ||
      !["App support", "General question", "Selling as a brand", "Feedback"].includes(subject)) {
    return response.status(400).json({ok: false});
  }

  const {RESEND_API_KEY, CONTACT_FROM, CONTACT_TO} = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) {
    return response.status(503).json({ok: false});
  }

  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json"},
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: email,
        subject: "Dropic support: " + subject,
        text: "Name: " + name + "\nEmail: " + email + "\n\n" + message
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!result.ok) return response.status(502).json({ok: false});
    return response.status(201).json({ok: true});
  } catch {
    return response.status(502).json({ok: false});
  }
}
