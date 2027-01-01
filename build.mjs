import {copyFile, cp, mkdir, writeFile} from "node:fs/promises";
import {pages, render} from "./pages.mjs";

await mkdir("dist",{recursive:true});
for (const file of ["index.html","admin.html","style.css","app.js","config.js","admin.js","admin.css"]) {
  await copyFile(file, "dist/" + file);
}
await cp("assets","dist/assets",{recursive:true});
await copyFile("node_modules/@supabase/supabase-js/dist/umd/supabase.js","dist/supabase.js");
for (const slug of Object.keys(pages)) await writeFile("dist/" + slug + ".html",render(slug));
