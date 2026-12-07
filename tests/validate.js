// Data validation: node tests/validate.js
const PRIV = new RegExp("home" + "ward", "i");
const fs = require("fs"), path = require("path");
const d = p => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", p), "utf8"));
const quiz = d("quiz.json"), terms = d("terms.json");
const bad = [];
const ids = new Set();
quiz.forEach(q => {
  if (ids.has(q.id)) bad.push("dup " + q.id);
  ids.add(q.id);
  if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) bad.push("options " + q.id);
  if (!(q.correctIndex >= 0 && q.correctIndex < 4)) bad.push("idx " + q.id);
  if (q.verified && !q.sourceRef) bad.push("noref " + q.id);
  if (PRIV.test(JSON.stringify(q))) bad.push("private " + q.id);
});
const META = /syllabus|criteri(on|a)|\bcategor(y|ies)\b|bloom|subtopic|\btopic\b|official|glossary|study book|the book|\bonline\b|candidate must/i;
quiz.filter(q => q.module !== "M0").forEach(q => { if (META.test(q.q + " " + q.options.join(" "))) bad.push("about the syllabus, not the subject: " + q.id); });
(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "lessons.json"), "utf8")).questions || []).forEach(u => { if (META.test(u.q + " " + (u.options || []).join(" ") + " " + (u.explain || ""))) bad.push("about the syllabus, not the subject: " + u.id); });
const stems = new Set();
quiz.forEach(q => { if (stems.has(q.q)) bad.push("repeated wording " + q.id); stems.add(q.q); });
const tid = new Set();
terms.forEach(t => {
  if (tid.has(t.id)) bad.push("dup " + t.id);
  tid.add(t.id);
  if (t.verified && !t.sourceRef) bad.push("noref " + t.id);
  if (PRIV.test(JSON.stringify(t))) bad.push("private " + t.id);
});
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
if (PRIV.test(html)) bad.push("index.html mentions a private name");
if (/peoplecert|jaron/i.test(html)) bad.push("index.html mentions a personal or marked name");
if (bad.length) { console.error("VALIDATION FAILED", bad); process.exit(1); }
console.log("validation ok: " + quiz.length + " questions, " + terms.length + " terms");

// index.html is generated: it must match a fresh build from src/ and data/
const norm = s => s.replace(/"build":"[\d-]*"/, '"build":""').replace(/\r/g, "");
const fresh = require("child_process").execFileSync("python", ["-c",
  "import sys;sys.path.insert(0,'src');import build;sys.stdout.buffer.write(build.render('').encode('utf8'))"],
  { cwd: path.join(__dirname, ".."), maxBuffer: 1 << 26 }).toString("utf8");
if (norm(fresh) !== norm(html)) { console.error("VALIDATION FAILED: index.html is out of date. Run: python src/build.py"); process.exit(1); }
console.log("index.html matches its source");
