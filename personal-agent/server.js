const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");
const ROOT = path.join(__dirname, "public");
const PORT = process.env.PORT || 3000;
const mime = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".webmanifest":"application/manifest+json"};
function send(res, status, body, type="application/json; charset=utf-8") { res.writeHead(status, {"content-type":type,"cache-control":"no-store","x-content-type-options":"nosniff"}); res.end(typeof body === "string" ? body : JSON.stringify(body)); }
function replyFor(message) {
  const text = String(message || "").slice(0, 3000).trim();
  const lower = text.toLowerCase();
  if (!text) return {reply:"Tell me what you want me to take care of.", actions:[]};
  if (/email|gmail|inbox|outlook/.test(lower)) return {reply:"I can help organise an email briefing. Connect an email account in Settings before any mailbox data can be accessed. No email has been read or sent in this preview.", actions:[{label:"Connect email",kind:"connector",status:"not_connected"}]};
  if (/instagram|caption|social post|post/.test(lower)) return {reply:"I can draft a post and caption here. Publishing requires an authorised social account and your approval. Nothing has been published.", actions:[{label:"Create a draft",kind:"draft",status:"available"}]};
  if (/price|flight|alert|track/.test(lower)) return {reply:"I can help define a price watch. Live price monitoring needs a connected data source and an enabled schedule. No live alert is running yet.", actions:[{label:"Set up a price watch",kind:"setup",status:"needs_setup"}]};
  if (/report|trend|research/.test(lower)) return {reply:"I can prepare a research brief. Live trend data requires a connected source; this preview does not claim to have checked current trends.", actions:[{label:"Create a report brief",kind:"draft",status:"available"}]};
  if (/book|ticket|order|buy|reserve/.test(lower)) return {reply:"I can help prepare a booking or order, but I won't place it without a supported provider, account authorisation and your final confirmation.", actions:[{label:"Prepare booking details",kind:"approval",status:"requires_confirmation"}]};
  return {reply:"I’ve understood your request. In this first preview I can help plan the task, create drafts and show what permissions or connections are needed. Real external actions will only run after the relevant account is connected and you approve them.", actions:[{label:"Break this into steps",kind:"plan",status:"available"}]};
}
const server = http.createServer((req,res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") return send(res,200,{ok:true,app:"personal-agent",mode:"preview"});
  if (req.method === "POST" && url.pathname === "/api/chat") {
    let raw = ""; req.on("data", chunk => { raw += chunk; if (raw.length > 12000) req.destroy(); });
    req.on("end", () => { try { const data=JSON.parse(raw || "{}"); send(res,200,{ok:true,...replyFor(data.message)}); } catch { send(res,400,{ok:false,error:"Invalid request"}); } });
    return;
  }
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const file = path.resolve(ROOT, "." + pathname);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT,"index.html")) return send(res,403,{error:"Forbidden"});
  fs.readFile(file,(err,data) => { if(err) return send(res,404,{error:"Not found"}); send(res,200,data,mime[path.extname(file)] || "application/octet-stream"); });
});
server.listen(PORT, () => console.log("Personal Agent listening on " + PORT));
