/* Builds posts-index.js from the markdown files in posts/.
   Run by hand with:  node scripts/build-posts-index.js
   Or automatically by the GitHub Action whenever posts/ changes. */

const fs = require("fs");
const path = require("path");

const postsDir = path.join(__dirname, "..", "posts");
const outFile = path.join(__dirname, "..", "posts-index.js");

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) { return { data: {}, body: text }; }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) { continue; }
    data[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return { data, body: text.slice(match[0].length) };
}

function displayDate(iso) {
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d)) { return iso; }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const posts = [];
for (const file of fs.readdirSync(postsDir).sort()) {
  if (!file.endsWith(".md") || file.startsWith("_")) { continue; }
  const { data } = parseFrontmatter(fs.readFileSync(path.join(postsDir, file), "utf8"));
  if (!data.title || !data.date) {
    console.warn("skipping " + file + " (needs title and date in frontmatter)");
    continue;
  }
  const slug = file.slice(0, -3);
  posts.push({
    title: data.title,
    file: slug,
    iso: data.date,
    date: displayDate(data.date),
    kind: data.kind || "post",
    topic: data.topic || "",
    blurb: data.blurb || ""
  });
}

posts.sort((a, b) => (a.iso < b.iso ? 1 : -1));

const lines = posts.map(p => "  " + JSON.stringify(p)).join(",\n");
const output = "/* GENERATED FILE — do not edit by hand.\n" +
  "   Rebuilt from posts/*.md by scripts/build-posts-index.js\n" +
  "   (runs automatically on every push via .github/workflows). */\n" +
  "var POSTS = [\n" + lines + "\n];\n";

fs.writeFileSync(outFile, output);
console.log("posts-index.js: " + posts.length + " post(s)");
