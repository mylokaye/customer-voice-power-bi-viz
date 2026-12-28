import { copyFileSync, mkdirSync, readFileSync } from "node:fs";

const { visual } = JSON.parse(readFileSync("pbiviz.json", "utf8"));
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
mkdirSync("../pbiviz-exports", { recursive: true });
copyFileSync(`dist/${visual.guid}.${visual.version}.pbiviz`, `../pbiviz-exports/CustomerVoiceGauge-${version}.pbiviz`);
