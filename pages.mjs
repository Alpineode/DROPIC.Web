// Draft copy. Replace the operator, retention and vendor information after review.
export const pages = {
  support: ["DROPIC support",
    "For help with an account, an order or an accessibility issue, email us or use the support form. Include the device type, app version and a brief description. Never send passwords, verification codes, card details or private chat histories.",
    "To report unwanted behaviour, use Report or Block where available in the app. For urgent moderation help, email a profile name or listing reference. For a review of a moderation decision, include the notice reference."],
  "delete-account": ["Delete your DROPIC account",
    "In DROPIC open Profile → Settings → Delete account. Check the email shown, enter your password in the app and choose Delete account forever. If you switch accounts, repeat this for each account you want to delete. Uninstalling alone leaves your account active.",
    "Without the app, request deletion by email using the link below from your registered address. Identify the account and ask to delete it and its associated data. We may need to confirm ownership. Never send your password, login code or identity documents by email.",
    "Deletion is permanent. It removes your profile, profile picture, likes, saved items, follows and addresses. Buyer chats are removed. Seller deletion removes the shop, products, posts and business and bank details held in the shop profile. Sellers with paid orders awaiting shipment need to resolve those orders first. Contact support if you cannot do this.",
    "Past orders can remain with the other party. Required accounting, dispute, security or moderation records may be retained separately. Contact support for a data-specific request. Retention periods and the handling of provider backups still require confirmation before launch."],
  "community-guidelines": ["Community guidelines",
    "Share fashion content you own or have permission to publish. Represent your brand, stock, prices and products accurately. Respect others’ privacy and keep order conversations relevant.",
    "We prohibit harassment, threats, hate, sexual exploitation, child abuse material, non-consensual images, impersonation, counterfeit goods, scams, spam, unlawful items and attempts to obtain passwords or payment codes.",
    "Use Report for content or messages and Block to limit contact. Do not redistribute harmful material. Moderators may review reported content and nearby messages, restrict chat, suspend accounts or remove content. Contact support to ask for review."],
  terms: ["Terms of use",
    "DROPIC helps you discover fashion brands. Use an account you control and keep your credentials private. Follow the community guidelines. You remain responsible for your uploads and grant DROPIC permission to host and display them to provide the service.",
    "Only list products you are authorised to offer. Describe items accurately and respect copyright, trademarks and privacy. Misuse can lead to removal of posts or restrictions on access. You can request a review through support.",
    "This release is for discovery. Test transactions are simulations. Do not enter real payment details or dispatch goods based on a test order. Commercial terms, fees, shipping and returns must be agreed before sales open.",
    "You can close your account in Settings. See the account deletion page for details."],
  privacy: ["Privacy notice",
    "DROPIC uses your email, account identifiers and authentication data to run your account. Your profile, uploads and shop information can be public. Followers can view likes. Saved items are private. We use follows and preferences to show relevant content.",
    "Seller review can involve business, contact and banking information. Order functions can involve addresses, items, transaction references, messages and refunds. The discovery release does not enable real purchases. Test payments use Stripe test mode only.",
    "Supabase provides authentication, database and file storage. We use session credentials to keep you signed in. Optional notifications use device push tokens, Expo and platform delivery services. Manage notifications in Settings and on your device. Photo selection enables uploads.",
    "Reports may include account and content identifiers, reasons and messages. Authorised moderators can inspect a reported message with up to five messages before and after it. Opening the report is logged.",
    "The website uses Vercel hosting. Support requests can involve your name, email, subject and message, Resend for delivery, Cloudflare Turnstile for abuse protection and Upstash for rate limiting. Technical data can include network and device information.",
    "Contact us for access, correction or deletion. See the deletion page for what remains after closure. Controller details, processing locations, transfers, provider arrangements and retention schedules must be verified before publication."],
  imprint: ["Operator information",
    "DROPIC · Alpineode. The legal entity, registered address, representative, registration details and hosting locations are pending confirmation. Contact support for questions."]
};

const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function render(slug) {
  const [title,...paragraphs] = pages[slug];
  const subject = slug === "delete-account" ? "Delete my DROPIC account" : "DROPIC support";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${escape(title)} · DROPIC</title>
<style>body{margin:auto;padding:36px 6vw;max-width:660px;background:#101010;color:#fafafa;font:17px/1.55 system-ui}h1{font-size:clamp(30px,7vw,54px);line-height:1.05;letter-spacing:-.04em}a{color:inherit;text-underline-offset:4px;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:16px;margin-top:44px;border-top:1px solid #666;padding-top:24px}aside{color:#ddd}</style></head>
<body><main><a href="/">DROPIC</a><h1>${escape(title)}</h1>
<aside>Preview draft · Pending approval</aside>
${paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')}
<a href="mailto:info@dropic-app.com?subject=${encodeURIComponent(subject)}">${subject} · info@dropic-app.com</a>
<nav><a href="/#support">Contact form</a>${Object.entries(pages).filter(([key])=>key!==slug).map(([key,[label]])=>'<a href="/'+key+'">'+escape(label)+'</a>').join('')}</nav>
</main></body></html>`;
}
