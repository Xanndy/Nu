const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const files = [
  "index.html",
  "app.js",
  "manifest.json",
  "sw.js",
  "icon.png",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png"
];

for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}

fs.cpSync(path.join(root, "icons"), path.join(output, "icons"), { recursive: true });
