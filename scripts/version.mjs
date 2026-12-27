import { readFileSync, writeFileSync } from "node:fs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const { version } = read("package.json");
if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error("Use a numeric major.minor.patch version for Power BI.");
}
const manifest = read("pbiviz.json");
const target = version + ".0";
if (process.argv.includes("--check")) {
    const lock = read("package-lock.json");
    if (manifest.visual.version !== target || manifest.version !== target ||
        lock.version !== version || lock.packages[""].version !== version) {
        throw new Error("Version mismatch. Run npm install --package-lock-only and node scripts/version.mjs.");
    }
} else {
    manifest.visual.version = manifest.version = target;
    writeFileSync("pbiviz.json", JSON.stringify(manifest, null, 2) + "\n");
}
