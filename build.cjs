const fs = require("node:fs");
const path = require("node:path");
const manifest = require("./manifest.json");
const pkg = require("./package.json");

if (manifest.id !== pkg.name || manifest.version !== pkg.version) {
  throw new Error("package.json and manifest.json must agree on ID and version");
}

// The plugin is standalone CommonJS. Keep the release readable and byte-identical.
fs.copyFileSync(path.join(__dirname, "src/main.js"), path.join(__dirname, "main.js"));
