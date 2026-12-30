import {createHash} from "node:crypto";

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

  // Quietly discard submissions caught by the honeypot.
  if (String(data.website || "").trim()) return response.status(200).json({ok: true});

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();
  const message = String(data.message || "").trim();
  const subject = String(data.subject || "");
  const turnstileToken = String(data.turnstileToken || "");
  if (!name || name.length > 120 || email.length > 254 ||
      !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ||
      !message || message.length > 5000 || !data.consent ||
      !["App support", "General question", "Selling as a brand", "Feedback"].includes(subject) ||
      !turnstileToken || turnstileToken.length > 2048) {
    return response.status(400).json({ok: false});
  }

  const {
    RESEND_API_KEY, CONTACT_FROM, CONTACT_TO,
    TURNSTILE_SECRET_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
  } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO ||
      !TURNSTILE_SECRET_KEY || !UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN) {
    return response.status(503).json({ok: false});
  }

  try {
    const forwardedFor = request.headers["x-forwarded-for"];
    const ip = (typeof forwardedFor === "string" ? forwardedFor.split(",")[0].trim() : "") ||
      request.socket?.remoteAddress || "unknown";
    const ipHash = createHash("sha256").update(ip).digest("hex");
    const redisUrl = UPSTASH_REDIS_REST_URL.replace(/\\/$/, "");
    const redisHeaders = {Authorization: "Bearer " + UPSTASH_REDIS_REST_TOKEN};

    const limitResponse = await fetch(redisUrl + "/incr/dropic-contact:" + ipHash, {
      headers: redisHeaders,
      signal: AbortSignal.timeout(5000)
    });
    if (!limitResponse.ok) throw new Error("Rate limit unavailable");
    const limitData = await limitResponse.json();
    const attempts = Number(limitData.result);
    if (!Number.isFinite(attempts)) throw new Error("Invalid rate limit response");
    if (attempts === 1) {
      const expiry = await fetch(redisUrl + "/expire/dropic-contact:" + ipHash + "/3600", {
        headers: redisHeaders,
        signal: AbortSignal.timeout(5000)
      });
      if (!expiry.ok) throw new Error("Rate limit expiry failed");
    }
    if (attempts > 5) return response.status(429).json({ok: false});

    const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {"Content-Type": "application/x-www-form-urlencoded"},
      body: new URLSearchParams({
        secret: TURNSTILE_SECRET_KEY,
        response: turnstileToken,
        remoteip: ip
      }),
      signal: AbortSignal.timeout(8000)
    });
    if (!verification.ok) return response.status(502).json({ok: false});
    const verificationData = await verification.json();
    if (!verificationData.success) return response.status(400).json({ok: false});

    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json"},
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: email,
        subject: "Dropic support: " + subject,
        text: "Name: " + name + "\\nEmail: " + email + "\\n\\n" + message
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!result.ok) return response.status(502).json({ok: false});
    return response.status(201).json({ok: true});
  } catch {
    return response.status(503).json({ok: false});
  }
}
