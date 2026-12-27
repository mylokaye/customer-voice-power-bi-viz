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
const { content } = JSON.parse(execFileSync("unzip", ["-p", file, "resources/*.json"], { maxBuffer: 8e6 }));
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
        tooltipService: { enabled: () => true, show: o => calls.push(o), hide() {}, move() {} }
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
    document.getElementById("result").textContent = "PASS";
}
