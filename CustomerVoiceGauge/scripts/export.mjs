import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import JSZip from "jszip";

const { visual } = JSON.parse(readFileSync("pbiviz.json", "utf8"));
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const archive = await JSZip.loadAsync(readFileSync(`dist/${visual.guid}.${visual.version}.pbiviz`), { checkCRC32: true });

// pbiviz timestamps every ZIP entry at build time. Keep the payload intact.
archive.forEach((_, entry) => {
    entry.date = new Date("1980-01-01T00:00:00Z");
});
const output = await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
mkdirSync("../pbiviz-exports", { recursive: true });
writeFileSync(`../pbiviz-exports/CustomerVoiceGauge-${version}.pbiviz`, output);
