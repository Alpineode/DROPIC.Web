import {pages,render} from "./pages.mjs";
import http from "node:http";
import {readFile, appendFile, mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DROPIC_DATA_DIR || path.join(root, ".dropic-data");
const types = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".png":"image/png",".jpg":"image/jpeg"};
const publicFiles = new Set(["index.html","style.css","app.js","config.js"]);
const reply = (res, status, body, type="application/json") => {
  res.writeHead(status, {"Content-Type":type}); res.end(body);
};
const server = http.createServer(async (req,res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (pathname === "/api/contact" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16000) return reply(res,413,'{"ok":false}');
      }
      let data;
      try { data = JSON.parse(body); } catch { return reply(res,400,'{"ok":false}'); }
      const name = String(data.name || "").trim(), email = String(data.email || "").trim();
      const message = String(data.message || "").trim(), subject = String(data.subject || "");
      if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !message || message.length > 5000 || !["App support","General question","Selling as a brand","Feedback"].includes(subject) || !data.consent)
        return reply(res,400,'{"ok":false}');
      await mkdir(dataDir,{recursive:true,mode:0o700});
      await appendFile(path.join(dataDir,"messages.jsonl"), JSON.stringify({receivedAt:new Date().toISOString(),name,email,subject,message})+"\n",{encoding:"utf8",mode:0o600});
      return reply(res,201,'{"ok":true}');
    }
    if (req.method !== "GET" && req.method !== "HEAD") return reply(res,405,'{"ok":false}');
    const file = pathname === "/" ? "index.html" : pathname.slice(1);
    if (Object.hasOwn(pages,file))
      return reply(res,200,req.method === "HEAD" ? "" : render(file),types[".html"]);
    const asset = /^assets\/[a-zA-Z0-9_-]+\.(png|jpg)$/.test(file);
    if (!publicFiles.has(file) && !asset) return reply(res,404,"Not found","text/plain");
    const content = await readFile(path.join(root,file));
    return reply(res,200,req.method === "HEAD" ? "" : content,types[path.extname(file)]);
  } catch { return reply(res,404,'{"ok":false}'); }
});
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
server.listen(port, host, () => console.log(`Dropic: http://localhost:${port}`));
