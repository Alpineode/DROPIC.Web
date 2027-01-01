import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pages,render} from "./pages.mjs";
const read = path => readFileSync(path,"utf8");
const config = JSON.parse(read("vercel.json"));
test("every public page has a landing link and Vercel route",()=>{
  for(const slug of Object.keys(pages)){
    assert.ok(read("index.html").includes('href="/'+slug+'"'));
    assert.ok(config.rewrites.some(r=>r.source==="/"+slug && r.destination==="/"+slug+".html"));
    assert.ok(render(slug).includes("mailto:info@dropic-app.com"));
  }
  assert.match(render("delete-account"),/Delete%20my%20DROPIC%20account/);
});
test("admin loads local code with browser protections",()=>{
  assert.doesNotMatch(read("admin.html"),/<script src="https?:/);
  assert.match(read("admin.js"),/persistSession:false/);
  assert.match(read("admin.js"),/challengeAndVerify/);
  assert.match(read("admin.js"),/rpc\("dropic_is_admin"\)/);
  assert.match(config.headers[0].headers.find(h=>h.key==="Content-Security-Policy").value,/frame-ancestors 'none'/);
});
