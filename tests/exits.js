// Ways out and sequencing: node tests/exits.js
const { chromium } = require("playwright-core");
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const mime = { ".html": "text/html", ".js": "text/javascript" };
const srv = http.createServer((q, r) => { let p = q.url.split("?")[0]; if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", mime[path.extname(f)] || "text/plain"); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(0, r));
  let b; for (const ch of ["msedge", "chrome"]) { try { b = await chromium.launch({ channel: ch }); break; } catch (e) {} }
  const pg = await (await b.newContext({ viewport: { width: 375, height: 740 } })).newPage();
  const errs = []; pg.on("pageerror", e => errs.push(String(e))); pg.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text()); });
  await pg.goto("http://localhost:" + srv.address().port + "/");
  let n = 0; const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); n++; console.log("ok", m); };
  const tab = t => pg.click('nav button[data-v="' + t + '"]');
  const count = s => pg.locator(s).count();
  ok(await count("#app [data-a=startrev]") === 0, "no review prompt before the baseline");
  await tab("cards"); await pg.click("[data-a=startrev]"); await pg.click("[data-a=revshow]"); await pg.click("[data-a=revno]");
  await pg.click("[data-a=revdone]"); ok(await count("[data-a=openterm]") > 0, "a review can be stopped");
  await tab("quiz"); ok(!/Review:.*Syllabus|See Syllabus/.test(await pg.locator("#app").innerText()), "a missed review logs the meaning");
  ok(await pg.inputValue("#uqm") === "M1" || await pg.inputValue("#uqm") === "ALL", "picker has a value");
  for (const v of ["baseline", "sim"]) {
    await pg.click("[data-a=qstart][data-v=" + v + "]"); await pg.click("[data-a=qleave]");
    ok(await count("[data-a=qpick]") > 0, v + ": one tap does not leave");
    await pg.click("[data-a=qleave]"); ok(await count("[data-a=qstart]") > 0, v + ": second tap leaves");
  }
  await tab("learn"); await pg.click("[data-a=openlesson] >> nth=0");
  const t = await pg.locator("#app").innerText();
  ok(!/Nothing more to do|step 3 of/i.test(t) && /step 1 of 2/i.test(t), "first lesson has two steps only");
  await tab("learn"); await pg.click("[data-a=lback]"); await pg.click("[data-a=openlesson] >> nth=6");
  await pg.click("[data-a=lquiz][data-v=M5]");
  ok(await pg.inputValue("#uqm") === "M5" && await pg.inputValue("#qm") === "M5", "Go to practice opens that module");
  await tab("today"); ok(/Modules passed at 100%\s*0 of 6/.test(await pg.locator("#app").innerText()), "weekly number starts at 0 of 6");
  for (const [pct, want] of [[95, "0 of 6"], [100, "1 of 6"]]) {
    await pg.evaluate(p => { act("guidehide"); S.modules.find(m => m.id === "M1").quizzes = [{ ts: Date.now(), pct: p }]; render(); }, pct);
    ok(new RegExp("Modules passed at 100%\\s*" + want).test(await pg.locator("#app").innerText()), pct + "% on the module quiz shows " + want);
  }
  ok(errs.length === 0, "no console errors " + JSON.stringify(errs));
  console.log("ALL PASSED (" + n + " checks)");
  await b.close(); srv.close();
})().catch(e => { console.error(e.message); process.exit(1); });
