// إذا استعملت نطاقا خاصا، اكتب هنا اسم المستخدم واسم المستودع
let OWNER = "", REPO = "";
const BRANCH = "main";

const courses = [
 ["international-relations","العلاقات الدولية","نظريات العلاقات الدولية وفاعلوها وقضاياها المعاصرة."],
 ["arab-thought","إشكالات الفكر العربي المعاصر","أسئلة النهضة والتراث والحداثة والهوية في الفكر العربي."],
 ["epistemology","الإبستمولوجيا ونظرية المعرفة","طبيعة المعرفة ومناهجها ومعايير صدقها."],
 ["orientalism","الاستشراق والإسلاميات التطبيقية","دراسة الخطاب الاستشراقي ومناهج الإسلاميات التطبيقية."],
 ["terminology","علم المصطلح","نشأة المصطلحات وتعريفها وتوحيدها ونقلها بين اللغات."],
 ["knowledge-integration","مصادر المعرفة وتكامل العلوم","الوحي والعقل والتجربة، وسبل التكامل بين العلوم."]
];

if (!OWNER && location.hostname.endsWith(".github.io")) {
  OWNER = location.hostname.split(".")[0];
  REPO = location.pathname.split("/")[1] || location.hostname;
  if (REPO.endsWith(".html")) REPO = location.hostname;
}
const gh = `https://github.com/${OWNER}/${REPO}`;
const note = document.getElementById("note");
const say = t => { note.textContent = t; note.hidden = false; };
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids); return e;
};

const $ = id => document.getElementById(id);
const sections = [["content/articles","مقال"],["content/books","كتاب"],["content/achievements","إنجاز أستاذ"]];
const boxes = [];
function addBox(parent, folder, title, desc) {
  const count = el("p", {className:"count"});
  const ul = el("ul", {}, el("li", {textContent:"جارٍ التحميل…"}));
  const card = el("article", {className:"card"});
  if (title) card.append(el("h3", {textContent:title}), el("p", {className:"muted", textContent:desc}));
  const up = el("button", {type:"button", textContent:"رفع ملف هنا"});
  if (folder === "content/achievements") up.textContent = "إضافة إنجاز";
  up.onclick = () => location.href = "publish.html?to=" + encodeURIComponent(folder);
  card.append(count, ul, up);
  parent.append(card);
  boxes.push({folder, ul, count});
}
if ($("courseGrid")) for (const [id, name, desc] of courses) addBox($("courseGrid"), `lectures/${id}`, name, desc);
for (const box of document.querySelectorAll("[data-box]")) addBox(box, box.dataset.box);
async function load() {
  if (!OWNER) throw new Error("local");
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/git/trees/${BRANCH}?recursive=1`);
  if (!r.ok) throw new Error(r.status);
  const files = (await r.json()).tree;
  for (const {folder, ul, count} of boxes) {
    const text = folder === "content/achievements";
    const mine = files.filter(f => f.path.startsWith(folder + "/") && (text ? /\.txt$/i : /\.pdf$/i).test(f.path) && !f.path.endsWith("/readme.txt"))
      .sort((a, b) => a.path.localeCompare(b.path, "ar", {numeric:true}));
    count.textContent = `العدد: ${mine.length}`;
    ul.replaceChildren(...mine.map(f => {
      const file = f.path.split("/").pop();
      const url = f.path.split("/").map(encodeURIComponent).join("/");
      const li = el("li", {}, el("strong", {textContent:file.replace(/\.(pdf|txt)$/i, "").replace(/_/g, " ")}));
      if (text) {
        const p = el("p"); li.append(p);
        fetch(url).then(x => x.ok ? x.text() : "ستظهر التفاصيل بعد دقائق.").then(t => p.textContent = t).catch(() => {});
      } else li.append(el("div", {},
        el("a", {textContent:"قراءة", href:url, target:"_blank"}),
        el("a", {textContent:"تحميل", href:url, download:file})));
      return li;
    }));
    if (!mine.length) ul.append(el("li", {textContent:"لم يُنشر شيء بعد."}));
  }
}
if ($("form")) {
for (const [id, name] of courses) $("subject").append(new Option(`محاضرة: ${name}`, `lectures/${id}`));
for (const [folder, name] of sections) $("subject").append(new Option(name, folder));

const isText = () => $("subject").value === "content/achievements";
function fields() {
  $("fileRow").hidden = isText();
  $("textRow").hidden = !isText();
  $("titleRow").hidden = !isText();
}
const to = new URLSearchParams(location.search).get("to");
if ([...$("subject").options].some(o => o.value === to)) $("subject").value = to;
$("subject").onchange = fields; fields();
$("repoRow").hidden = !!OWNER;

$("form").addEventListener("submit", ev => {
  ev.preventDefault();
  const status = t => $("status").textContent = t;
  const [owner, repo] = OWNER ? [OWNER, REPO] : $("repo").value.trim().replace(/^https:\/\/github\.com\//, "").split("/");
  if (!owner || !repo) return status("اكتب المستودع بالشكل: اسم المستخدم/اسم المستودع.");
  const base = `https://github.com/${owner}/${repo}`;
  const folder = $("subject").value;
  let url = `${base}/upload/${BRANCH}/${folder}`;
  if (isText()) {
    const title = $("title").value.trim().replace(/[\\/:*?"<>|#%]/g, "-");
    const details = $("details").value.trim();
    if (!title || !details) return status("اكتب العنوان والتفاصيل.");
    url = `${base}/new/${BRANCH}/${folder}?filename=${encodeURIComponent(title + ".txt")}&value=${encodeURIComponent(details)}`;
  }
  location.href = url;
});
}

if (boxes.length) load().catch(e => {
  $("note").textContent = e.message === "local" ? "يظهر المحتوى بعد نشر الموقع على GitHub Pages." : "تعذر تحميل المحتوى. تأكد أن المستودع عام، أو أعد المحاولة بعد ساعة.";
  $("note").hidden = false;
  for (const {ul} of boxes) ul.replaceChildren();
});
if (new URLSearchParams(location.search).has("admin")) localStorage.setItem("admin", "1");
if (!localStorage.getItem("admin")) {
  document.querySelectorAll('.card button, nav a[href="publish.html"], #publish').forEach(e => e.remove());
}
