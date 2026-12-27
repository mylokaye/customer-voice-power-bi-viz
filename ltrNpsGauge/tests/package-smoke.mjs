// Run after npm run build. Requires unzip and Chrome or Chromium.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const chrome = process.env.CHROME_PATH || (process.platform === "darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome");
const { version } = JSON.parse(readFileSync("package.json"));
const file = "../pbiviz-exports/LtrNpsGauge-" + version + ".pbiviz";
const { content, capabilities } = JSON.parse(execFileSync("unzip", ["-p", file, "resources/*.json"], { maxBuffer: 8e6 }));
for (const role of ["score", "target"]) {
    if (!capabilities.dataRoles.find(r => r.name === role)?.requiredTypes?.some(t => t.numeric)) {
        throw Error("Missing numeric validation for " + role);
    }
}
for (const count of [{ score: 1, target: 0, tooltips: 0 }, { score: 1, target: 1, tooltips: 0 },
    { score: 1, target: 0, tooltips: 2 }, { score: 1, target: 1, tooltips: 2 }]) {
    const matches = capabilities.dataViewMappings.filter(mapping => mapping.conditions.some(condition =>
        Object.entries(condition).every(([role, limits]) =>
            count[role] >= (limits.min ?? 0) && count[role] <= (limits.max ?? Infinity))));
    const expected = count.target || count.tooltips ? "table" : "single";
    if (matches.length !== 1 || !matches[0][expected]) throw Error("Unexpected mapping for " + JSON.stringify(count));
}
const dir = mkdtempSync(join(tmpdir(), "gauge-"));
try {
    writeFileSync(join(dir, "visual.js"), content.js);
    writeFileSync(join(dir, "visual.css"), content.css);
    const html = join(dir, "test.html");
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="visual.css">
<div id="root"></div><pre id="result"></pre>
<script>window.powerbi={}; window.onerror=m=>result.textContent=m;</script>
<script src="visual.js"></script><script>(${test.toString()})()</script>`);
    const dom = execFileSync(chrome, ["--headless", "--no-first-run", "--user-data-dir=" + join(dir, "profile"),
        "--dump-dom", pathToFileURL(html).href], { encoding: "utf8", maxBuffer: 8e6, stdio: ["ignore", "pipe", "ignore"] });
    const outcome = dom.match(/<pre id="result">(.*?)<\/pre>/s)?.[1];
    if (outcome !== "PASS") throw Error(outcome || "No result from Chrome");
    console.log("Gauge " + version + " package smoke tests passed");
} finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}

function test() {
    const root = document.getElementById("root");
    const calls = [];
    const host = {
        locale: "en-US",
        hostCapabilities: { allowInteractions: false },
        colorPalette: { background: { value: "#121212" }, foreground: { value: "#ffffff" }, positive: { value: "#00cc88" } },
        eventService: { renderingStarted() {}, renderingFinished() {}, renderingFailed(o, m) { throw Error(m); } },
        createSelectionManager: () => ({ showContextMenu: id => calls.push(id) }),
        createSelectionIdBuilder: () => ({ withMeasure: q => ({ createSelectionId: () => ({ q }) }) }),
        tooltipService: { enabled: () => true, show: o => calls.push(o), hide() { calls.push("hide"); }, move() { calls.push("move"); } }
    };
    const visual = Object.values(powerbi.visuals.plugins)[0].create({ element: root, host });
    const svg = root.querySelector('[role="img"]');
    const marker = svg.querySelector("circle");
    const column = { displayName: "Survey score", queryName: "score", format: "0.0" };
    function update(value, width = 240, objects = {}) {
        const height = width * 0.7;
        root.style.cssText = "width:" + width + "px;height:" + height + "px";
        visual.update({ viewport: { width, height }, dataViews: value === undefined ? [] :
            [{ metadata: { columns: [column], objects }, single: { value } }] });
    }
    function check(ok, label) { if (!ok) throw Error(label + " " + svg.getAttribute("aria-label")); }
    function interact() {
        marker.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, button: 2 }));
        svg.dispatchEvent(new MouseEvent("mouseenter"));
    }
    update();
    check(svg.style.display === "none", "landing");
    update(9, 150);
    check(root.firstChild.classList.contains("dark") && marker.getAttribute("fill") === "#00cc88", "theme");
    check(svg.querySelector("rect").style.display === "none", "compact");
    interact();
    check(!calls.length, "disabled interactions");
    host.hostCapabilities.allowInteractions = true;
    interact();
    check(calls[0].q === "score" && calls[1].identities[0].q === "score", "identities");
    update(9, 400, { colors: { goodColor: { solid: { color: "#123456" } } }, gaugeMode: { fontFamily: "Arial" } });
    check(marker.getAttribute("fill") === "#123456", "explicit color");
    const caption = [...svg.querySelectorAll("text")].find(el => el.textContent === column.displayName);
    check(caption.getBBox().width > 0 && getComputedStyle(caption).fontFamily.includes("Arial"), "expanded");
    column.objects = { general: { formatString: "0%" } };
    update(1, 240, { gaugeMode: { surfaceTheme: "light" } });
    check(!root.firstChild.classList.contains("dark") && caption.style.display === "none", "standard light");
    check(svg.ariaLabel.includes("100%"), "measure format");
    delete column.objects;
    update(8.5);
    check(svg.ariaLabel.includes("8.5, Passive"), "format reset");
    update(-24, 240, { gaugeMode: { mode: "nps" } });
    check(svg.ariaDescription.includes("-100"), "NPS");
    update(8, 150, { gaugeMode: { mode: "closedLoop" } });
    check(svg.ariaLabel.includes("Days"), "closed loop");
    host.colorPalette.isHighContrast = true;
    update(11);
    check(marker.getAttribute("fill") === "#ffffff", "high contrast");
    update(null);
    check(svg.ariaLabel.includes("No data"), "blank");
    host.colorPalette.isHighContrast = false;
    const score = { ...column, roles: { score: true } };
    const target = { displayName: "Goal", roles: { target: true }, format: "0.0" };
    const share = { displayName: "Share", roles: { tooltips: true }, format: "0%" };
    const count = { displayName: "Responses", roles: { tooltips: true }, format: "#,0" };
    function table(mode, columns, values, settings = {}) {
        visual.update({ viewport: { width: 240, height: 168 }, dataViews: [{
            metadata: { columns, objects: { gaugeMode: { mode }, ...settings } },
            table: { columns, rows: [values] }
        }] });
    }
    table("nps", [share, target, score, count], [0.42, 35, 25, 1234]);
    check(svg.ariaLabel.includes("25.0, Off target"), "NPS below dynamic target");
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    const tooltip = calls.at(-1);
    check(tooltip.identities[0].q === "score", "table score identity");
    for (const [name, text] of [["Share", "42%"], ["Responses", "1,234"], ["Goal", "35.0"]]) {
        check(tooltip.dataItems.some(i => i.displayName === name && i.value === text)
            && svg.ariaDescription.includes(name + ": " + text), "accessible " + name);
    }
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    svg.dispatchEvent(new MouseEvent("mousemove"));
    check(calls.at(-1) === "hide", "dismiss tooltip");
    table("nps", [score, target], [0, 0]);
    check(svg.ariaLabel.includes("On target") && !svg.ariaDescription.includes("Share"), "zero and reset");
    table("nps", [score, target], [-10, -20]);
    check(svg.ariaLabel.includes("Above target"), "negative goal");
    table("nps", [score, target], [25, null]);
    check(svg.ariaLabel.includes("On target") && svg.ariaDescription.includes("ignored"), "blank fallback");
    table("closedLoop", [score, target], [8, 9]);
    check(svg.ariaLabel.includes("8.0 Days, On target"), "dynamic days");
    table("closedLoop", [score, target], [8, 15]);
    check(svg.ariaLabel.includes("Off target") && svg.ariaDescription.includes("ignored"), "invalid goal");
    table("ltr", [score, target], [8.5, 6]);
    check(svg.ariaLabel.includes("Passive") && svg.ariaDescription.includes("Above"), "fixed LTR bands");
    table("ltr", [score, share], [null, 0]);
    check(svg.ariaLabel.includes("No data") && svg.ariaDescription.includes("Share: 0%"), "blank with extras");
    table("ltr", [target], [9]);
    check(svg.style.display === "none", "target without score");
    update("invalid");
    check(svg.ariaLabel.includes("Invalid score"), "non-numeric score");
    update(12);
    check(svg.ariaDescription.includes("Outside scale"), "out of range");
    update(22, 240, { gaugeMode: { mode: "nps" }, npsThresholds: { offTargetMax: 25, onTargetMax: 20 } });
    check(svg.ariaDescription.includes("Thresholds adjusted"), "inverted thresholds");
    update(9);
    check(!svg.ariaDescription.includes("Goal") && svg.ariaLabel.includes("Promoter"), "restore score only");
    document.getElementById("result").textContent = "PASS";
}
