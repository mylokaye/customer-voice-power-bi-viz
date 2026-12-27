"use strict";

import { valueFormatter } from "powerbi-visuals-utils-formattingutils";
import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import IVisualEventService = powerbi.extensibility.IVisualEventService;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import VisualTooltipDataItem = powerbi.extensibility.VisualTooltipDataItem;

import { displayMeasure, measureFormat, readMeasures, validTarget } from "./measures";
import { VisualFormattingSettingsModel } from "./settings";

const SVG_NS = "http://www.w3.org/2000/svg";
const ARC_CX = 120;
const ARC_CY = 112;
const ARC_R = 76;
const START_DEG = 160;
const SWEEP_DEG = 220;

interface ColorPair {
    dot: string;
    arc: string;
    text: string;
    badgeBg: string;
}

type Band = "bad" | "okay" | "good";

function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

function formatNumberLocale(val: number, locale: string, minFrac: number, maxFrac: number, useGrouping: boolean): string {
    try {
        return new Intl.NumberFormat(locale || undefined, {
            minimumFractionDigits: minFrac,
            maximumFractionDigits: maxFrac,
            useGrouping
        }).format(val);
    } catch {
        return val.toFixed(maxFrac);
    }
}

function ptDeg(deg: number): [number, number] {
    const rad = (deg * Math.PI) / 180;
    return [ARC_CX + ARC_R * Math.cos(rad), ARC_CY + ARC_R * Math.sin(rad)];
}

function arcDeg(d1: number, d2: number): string {
    const [x1, y1] = ptDeg(d1);
    const [x2, y2] = ptDeg(d2);
    const largeArc = d2 - d1 > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${ARC_R} ${ARC_R} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function normalizeHex(input: string | undefined, fallback: string): string {
    if (!input) {
        return fallback;
    }
    const trimmed = input.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
        return trimmed;
    }
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
        return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
    }
    return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
    const toHex = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) {
            h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        } else if (max === gn) {
            h = ((bn - rn) / d + 2) / 6;
        } else {
            h = ((rn - gn) / d + 4) / 6;
        }
    }
    return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    const hn = (((h % 360) + 360) % 360) / 360;
    if (s === 0) {
        const v = Math.round(l * 255);
        return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (tIn: number): number => {
        let t = tIn;
        if (t < 0) { t += 1; }
        if (t > 1) { t -= 1; }
        if (t < 1 / 6) { return p + (q - p) * 6 * t; }
        if (t < 1 / 2) { return q; }
        if (t < 2 / 3) { return p + (q - p) * (2 / 3 - t) * 6; }
        return p;
    };
    return [
        hue2rgb(hn + 1 / 3) * 255,
        hue2rgb(hn) * 255,
        hue2rgb(hn - 1 / 3) * 255
    ];
}

function relLuminance([r, g, b]: [number, number, number]): number {
    const f = (c: number) => {
        const cn = c / 255;
        return cn <= 0.03928 ? cn / 12.92 : Math.pow((cn + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
    const l1 = relLuminance(a);
    const l2 = relLuminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function blendRgba(fg: [number, number, number], alpha: number, bg: [number, number, number]): [number, number, number] {
    return [
        fg[0] * alpha + bg[0] * (1 - alpha),
        fg[1] * alpha + bg[1] * (1 - alpha),
        fg[2] * alpha + bg[2] * (1 - alpha)
    ];
}

function buildColorPair(baseHex: string, isDark: boolean): ColorPair {
    const rgb = hexToRgb(baseHex);
    const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    const surfaceRgb: [number, number, number] = isDark ? [28, 32, 43] : [255, 255, 255];
    const badgeAlpha = isDark ? 0.22 : 0.16;
    const badgeComposite = blendRgba(rgb, badgeAlpha, surfaceRgb);

    const arcSat = s < 0.08 ? s : clamp(s, 0.42, 0.74);
    const arcLight = isDark ? 0.34 : 0.84;
    const arcRgb = hslToRgb(h, arcSat, arcLight);

    const targetContrast = 4.8;
    const textSat = s < 0.08 ? s : clamp(s, 0.38, 0.78);
    let lo = isDark ? 0.52 : 0.12;
    let hi = isDark ? 0.94 : 0.58;
    let bestRgb = hslToRgb(h, textSat, isDark ? 0.80 : 0.32);

    for (let step = 0; step < 20; step++) {
        const mid = (lo + hi) / 2;
        const cand = hslToRgb(h, textSat, mid);
        const minC = Math.min(contrastRatio(cand, surfaceRgb), contrastRatio(cand, badgeComposite));
        if (minC >= targetContrast) {
            bestRgb = cand;
            if (isDark) {
                hi = mid;
            } else {
                lo = mid;
            }
        } else {
            if (isDark) {
                lo = mid;
            } else {
                hi = mid;
            }
        }
    }

    return {
        dot: baseHex,
        arc: rgbToHex(arcRgb[0], arcRgb[1], arcRgb[2]),
        text: rgbToHex(bestRgb[0], bestRgb[1], bestRgb[2]),
        badgeBg: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${badgeAlpha})`
    };
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs: Record<string, string>
): SVGElementTagNameMap[K] {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
    }
    return el;
}

export class Visual implements IVisual {
    private host: IVisualHost;
    private events: IVisualEventService;
    private selectionManager: ISelectionManager;
    private root: HTMLDivElement;
    private landingPageEl: HTMLDivElement;
    private svg: SVGSVGElement;
    private trackPath: SVGPathElement;
    private activePath: SVGPathElement;
    private minLabelEl: SVGTextElement;
    private maxLabelEl: SVGTextElement;
    private markerEl: SVGCircleElement;
    private readonly caption = createSvgEl("text", {
        x: "120", y: "65", "text-anchor": "middle", "font-size": "10", "font-weight": "500"
    });
    private scoreTextEl: SVGTextElement;
    private unitTextEl: SVGTextElement;
    private badgeRectEl: SVGRectElement;
    private badgeTextEl: SVGTextElement;

    private identities: powerbi.extensibility.ISelectionId[] = [];
    private tooltipItems: VisualTooltipDataItem[] = [];
    private isLandingPageOn: boolean = false;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;

    private readonly trackD: string = arcDeg(START_DEG, START_DEG + SWEEP_DEG);
    private readonly ltrPills: Record<Band, string> = {
        bad: arcDeg(160.0, 293.2),
        okay: arcDeg(312.8, 337.2),
        good: arcDeg(356.8, 380.0)
    };

    constructor(options: VisualConstructorOptions) {
        this.host = options.host;
        this.events = options.host.eventService;
        this.selectionManager = options.host.createSelectionManager();
        this.formattingSettingsService = new FormattingSettingsService();
        this.formattingSettings = new VisualFormattingSettingsModel();

        this.root = document.createElement("div");
        this.root.className = "ltr-nps-gauge-root";
        options.element.appendChild(this.root);

        const interactive = () => this.host.hostCapabilities?.allowInteractions !== false;
        // Native Power BI right-click context menu
        this.root.addEventListener("contextmenu", (event: MouseEvent) => {
            if (!interactive()) return;
            event.preventDefault();
            const point = [this.caption, this.activePath, this.markerEl, this.scoreTextEl, this.unitTextEl,
                this.badgeRectEl, this.badgeTextEl].some(el => el === event.target);
            const keyboard = event.target === this.svg && event.button !== 2;
            const identity = point || keyboard ? this.identities[0] : undefined;
            this.selectionManager.showContextMenu(identity ?? {}, {
                x: event.clientX,
                y: event.clientY
            });
        });

        // Landing page (shown before any Score measure is bound)
        this.landingPageEl = this.createLandingPage();
        this.landingPageEl.style.display = "none";
        this.root.appendChild(this.landingPageEl);

        this.svg = createSvgEl("svg", {
            viewBox: "0 0 240 168",
            preserveAspectRatio: "xMidYMid meet",
            role: "img",
            tabindex: "0",
            "aria-label": "LTR, NPS & Closed Loop Gauge"
        });

        // Native Power BI Tooltips (supports default & Report Page Tooltips)
        let tooltipOpen = false;
        const show = (x: number, y: number) => {
            if (!interactive() || !this.tooltipItems.length || !this.host.tooltipService.enabled()) return;
            tooltipOpen = true;
            this.host.tooltipService.show({
                dataItems: this.tooltipItems, identities: this.identities,
                coordinates: [x, y], isTouchEvent: false
            });
        };
        const hide = () => {
            if (!tooltipOpen) return;
            tooltipOpen = false;
            if (interactive()) this.host.tooltipService.hide({ immediately: true, isTouchEvent: false });
        };
        this.svg.addEventListener("mouseenter", event => show(event.clientX, event.clientY));
        this.svg.addEventListener("mousemove", event => {
            if (!tooltipOpen || !interactive() || !this.tooltipItems.length || !this.host.tooltipService.enabled()) return;
            this.host.tooltipService.move({
                dataItems: this.tooltipItems, identities: this.identities,
                coordinates: [event.clientX, event.clientY], isTouchEvent: false
            });
        });
        this.svg.addEventListener("mouseleave", hide);
        const showFromKeyboard = () => {
            const rect = this.scoreTextEl.getBoundingClientRect();
            show(rect.right, rect.top);
        };
        this.svg.addEventListener("focus", () => {
            if (this.svg.matches(":focus-visible")) showFromKeyboard();
        });
        this.svg.addEventListener("blur", hide);
        this.svg.addEventListener("keydown", event => {
            if (event.key === "Escape") hide();
            if (event.key === "Enter" && !event.repeat) showFromKeyboard();
        });

        const defs = createSvgEl("defs", {});
        const filter = createSvgEl("filter", {
            id: "pbi-dot-shadow",
            x: "-60%",
            y: "-60%",
            width: "220%",
            height: "220%"
        });
        const dropShadow = createSvgEl("feDropShadow", {
            dx: "0",
            dy: "1.5",
            stdDeviation: "1.8",
            "flood-color": "#0F172A",
            "flood-opacity": "0.22"
        });
        filter.appendChild(dropShadow);
        defs.appendChild(filter);
        this.svg.appendChild(defs);

        this.trackPath = createSvgEl("path", {
            d: this.trackD,
            fill: "none",
            stroke: "rgba(148,163,184,0.24)",
            "stroke-width": "22",
            "stroke-linecap": "round"
        });
        this.svg.appendChild(this.trackPath);

        this.activePath = createSvgEl("path", {
            d: "",
            fill: "none",
            "stroke-width": "22",
            "stroke-linecap": "round"
        });
        this.svg.appendChild(this.activePath);

        const [xMin] = ptDeg(START_DEG);
        const [xMax] = ptDeg(START_DEG + SWEEP_DEG);

        this.minLabelEl = createSvgEl("text", {
            x: xMin.toFixed(2),
            y: "163",
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "500"
        });
        this.minLabelEl.style.fontVariantNumeric = "tabular-nums";
        this.svg.appendChild(this.minLabelEl);

        this.maxLabelEl = createSvgEl("text", {
            x: xMax.toFixed(2),
            y: "163",
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "500"
        });
        this.maxLabelEl.style.fontVariantNumeric = "tabular-nums";
        this.svg.appendChild(this.maxLabelEl);

        this.markerEl = createSvgEl("circle", {
            cx: "120",
            cy: "36",
            r: "6.6",
            stroke: "#FFFFFF",
            "stroke-width": "2.5",
            filter: "url(#pbi-dot-shadow)"
        });
        this.svg.appendChild(this.markerEl);

        this.scoreTextEl = createSvgEl("text", {
            x: "120",
            y: "112",
            "text-anchor": "middle",
            "font-size": "40",
            "font-weight": "600",
            "letter-spacing": "-0.02em"
        });
        this.scoreTextEl.style.fontVariantNumeric = "tabular-nums";
        this.svg.appendChild(this.caption);
        this.svg.appendChild(this.scoreTextEl);

        this.unitTextEl = createSvgEl("text", {
            x: "120",
            y: "117",
            "text-anchor": "middle",
            "font-size": "12",
            "font-weight": "500",
            "fill-opacity": "0.78"
        });
        this.unitTextEl.textContent = "Days";
        this.unitTextEl.style.display = "none";
        this.svg.appendChild(this.unitTextEl);

        this.badgeRectEl = createSvgEl("rect", {
            x: "76",
            y: "126",
            width: "88",
            height: "24",
            rx: "12"
        });
        this.svg.appendChild(this.badgeRectEl);

        this.badgeTextEl = createSvgEl("text", {
            x: "120",
            y: "142.5",
            "text-anchor": "middle",
            "font-size": "13",
            "font-weight": "600"
        });
        this.svg.appendChild(this.badgeTextEl);

        this.root.appendChild(this.svg);
    }

    private createLandingPage(): HTMLDivElement {
        const container = document.createElement("div");
        container.className = "landing-page";

        const iconSvg = createSvgEl("svg", {
            viewBox: "0 0 240 168",
            width: "96",
            height: "67",
            "aria-hidden": "true"
        });
        iconSvg.appendChild(createSvgEl("path", {
            d: this.trackD,
            fill: "none",
            stroke: "rgba(148,163,184,0.35)",
            "stroke-width": "22",
            "stroke-linecap": "round"
        }));
        iconSvg.appendChild(createSvgEl("path", {
            d: this.ltrPills.good,
            fill: "none",
            stroke: "#B6E6CF",
            "stroke-width": "22",
            "stroke-linecap": "round"
        }));
        const [gx, gy] = ptDeg(358);
        iconSvg.appendChild(createSvgEl("circle", {
            cx: gx.toFixed(2),
            cy: gy.toFixed(2),
            r: "6.6",
            fill: "#4EA680",
            stroke: "#FFFFFF",
            "stroke-width": "2.5"
        }));
        container.appendChild(iconSvg);

        const title = document.createElement("div");
        title.className = "landing-title";
        title.textContent = "LTR, NPS & Closed Loop";
        container.appendChild(title);

        const hint = document.createElement("div");
        hint.className = "landing-hint";
        hint.textContent = "Drag a measure into the Score field, then choose a mode in Format visual.";
        container.appendChild(hint);

        return container;
    }

    private handleLandingPage(hasBoundField: boolean): boolean {
        if (!hasBoundField) {
            if (!this.isLandingPageOn) {
                this.isLandingPageOn = true;
                this.svg.style.display = "none";
                this.landingPageEl.style.display = "";
                this.tooltipItems = [];
            }
            return true;
        }

        if (this.isLandingPageOn) {
            this.isLandingPageOn = false;
            this.landingPageEl.style.display = "none";
            this.svg.style.display = "";
        }
        return false;
    }

    public update(options: VisualUpdateOptions): void {
        this.events.renderingStarted(options);

        try {
            const dataView = options.dataViews && options.dataViews[0];
            this.formattingSettings = this.formattingSettingsService.populateFormattingSettingsModel(
                VisualFormattingSettingsModel,
                dataView
            );

            const mode = String(this.formattingSettings.gaugeModeCard.mode.value?.value ?? "ltr");
            const isNps = mode === "nps";
            const isClosedLoop = mode === "closedLoop";
            const palette = this.host.colorPalette;
            const gauge = this.formattingSettings.gaugeModeCard;
            const surface = gauge.surfaceTheme.value?.value ?? "auto";
            const background = normalizeHex(palette.background?.value, "#FFFFFF");
            const isDark = surface === "dark" ||
                (surface === "auto" && relLuminance(hexToRgb(background)) < 0.18);
            this.root.style.setProperty("--gauge-font", gauge.fontFamily.value || "Inter");

            // Use the report's sentiment palette only for unset colour pickers.
            const colors = this.formattingSettings.colorsCard;
            const saved = dataView?.metadata.objects?.colors;
            if (surface === "auto") {
                if (saved?.goodColor == null) colors.goodColor.value = { value: normalizeHex(palette.positive?.value, colors.goodColor.value.value) };
                if (saved?.okayColor == null) colors.okayColor.value = { value: normalizeHex(palette.neutral?.value, colors.okayColor.value.value) };
                if (saved?.badColor == null) colors.badColor.value = { value: normalizeHex(palette.negative?.value, colors.badColor.value.value) };
            }

            const { width, height } = options.viewport;
            const compact = width < 210 || height < 147;
            const expanded = width >= 360 && height >= 252;
            this.svg.setAttribute("viewBox", compact ? "27 19 186 136" : "0 0 240 168");
            const showScale = !compact && Boolean(gauge.showScaleLabels.value);
            const showBadge = Boolean(this.formattingSettings.gaugeModeCard.showBadge.value);

            this.root.classList.toggle("dark", isDark);

            // Show only the threshold card for the active mode (LTR remains locked)
            this.formattingSettings.npsThresholdsCard.visible = isNps;
            this.formattingSettings.closedLoopCard.visible = isClosedLoop;

            // High-contrast accessibility support
            const isHighContrast = Boolean(palette.isHighContrast);

            this.root.classList.toggle("high-contrast", isHighContrast);
            if (isHighContrast) {
                this.root.style.setProperty("--gauge-fg", palette.foreground.value);
                this.root.style.setProperty("--gauge-bg", palette.background.value);
            }
            this.identities = [];
            // Show onboarding landing page when no Score field is bound
            const { score, target, extras } = readMeasures(dataView);
            if (this.handleLandingPage(Boolean(score))) {
                this.events.renderingFinished(options);
                return;
            }

            // Closed loop min/max sanitized upfront so scale labels stay accurate even on BLANK()
            const rawMinDays = this.formattingSettings.closedLoopCard.minDays.value ?? 0;
            const rawMaxDays = this.formattingSettings.closedLoopCard.maxDays.value ?? 14;
            const minDays = Math.max(0, Number.isFinite(rawMinDays) ? rawMinDays : 0);
            const maxDays = Math.max(minDays + 1, Number.isFinite(rawMaxDays) ? rawMaxDays : 14);

            const goodHex = normalizeHex(this.formattingSettings.colorsCard.goodColor.value?.value, "#4EA680");
            const okayHex = normalizeHex(this.formattingSettings.colorsCard.okayColor.value?.value, "#D69E36");
            const badHex = normalizeHex(this.formattingSettings.colorsCard.badColor.value?.value, "#DF7A7A");

            const scoreColumn = score.column;
            const measureDisplayName = scoreColumn.displayName || "Score";
            const formatString = measureFormat(scoreColumn);
            const rawVal = score.value;
            const minimum = isClosedLoop ? minDays : isNps ? -100 : 0;
            const maximum = isClosedLoop ? maxDays : isNps ? 100 : 10;
            const goal = validTarget(target, minimum, maximum);
            const locale = this.host.locale || "en-US";
            const details: VisualTooltipDataItem[] = [];
            if (target) {
                const name = target.column.displayName || "Target";
                const text = displayMeasure(target, locale);
                const fallback = goal === undefined ? " (ignored, using saved bands)" : "";
                details.push({ displayName: name, value: text + fallback });
            }
            const hasValue = typeof rawVal === "number" && Number.isFinite(rawVal);

            if (hasValue && scoreColumn?.queryName) {
                this.identities = [this.host.createSelectionIdBuilder()
                    .withMeasure(scoreColumn.queryName).createSelectionId()];
            }

            // Scale labels
            this.minLabelEl.textContent = isClosedLoop ? String(minDays) : (isNps ? "-100" : "0");
            this.maxLabelEl.textContent = isClosedLoop ? String(maxDays) : (isNps ? "+100" : "10");
            const scaleColor = isHighContrast
                ? palette.foreground.value
                : (isDark ? "#94A3B8" : "#8A94A6");
            this.minLabelEl.setAttribute("fill", scaleColor);
            this.maxLabelEl.setAttribute("fill", scaleColor);
            this.minLabelEl.style.display = showScale ? "" : "none";
            this.maxLabelEl.style.display = showScale ? "" : "none";

            this.caption.style.display = expanded ? "" : "none";
            this.caption.textContent = measureDisplayName;
            this.caption.setAttribute("fill", scaleColor);
            this.caption.setAttribute("font-size", "10");
            if (expanded && this.caption.getComputedTextLength() > 86) {
                this.caption.setAttribute("font-size", "8");
                const letters = Array.from(measureDisplayName);
                let low = 0;
                let high = letters.length;
                while (low < high) {
                    const mid = Math.ceil((low + high) / 2);
                    this.caption.textContent = letters.slice(0, mid).join("") + "…";
                    if (this.caption.getComputedTextLength() <= 86) low = mid;
                    else high = mid - 1;
                }
                this.caption.textContent = letters.slice(0, low).join("") + "…";
            }
            this.badgeTextEl.setAttribute("font-size", compact ? "15" : "13");
            const scoreSize = (isClosedLoop ? 38 : 40) + (compact ? 4 : expanded ? -4 : 0);
            // Center score & unit positioning
            this.scoreTextEl.setAttribute("y", isClosedLoop ? "101" : "112");
            this.scoreTextEl.setAttribute("font-size", String(scoreSize));

            this.trackPath.setAttribute(
                "stroke",
                isHighContrast ? palette.foreground.value : "rgba(148,163,184,0.24)"
            );
            this.trackPath.setAttribute("stroke-opacity", isHighContrast ? "0.4" : "1");

            this.badgeRectEl.setAttribute("stroke", isHighContrast ? palette.foreground.value : "none");
            const bounds = `Minimum ${this.minLabelEl.textContent}, maximum ${this.maxLabelEl.textContent}`;
            const setDetails = (range?: string) => {
                for (const extra of extras) {
                    details.push({ displayName: extra.column.displayName, value: displayMeasure(extra, locale) });
                }
                if (range) details.unshift({ displayName: "Range", value: range });
                this.tooltipItems.push(...details);
                const description = [bounds, ...details.map(item => item.displayName + ": " + item.value)];
                this.svg.setAttribute("aria-description", description.join(". "));
            };
            if (isClosedLoop && (rawMinDays !== minDays || rawMaxDays !== maxDays)) {
                details.push({ displayName: "Scale adjusted", value: bounds });
            }
            if (!hasValue) {
                this.activePath.style.display = "none";
                this.markerEl.style.display = "none";
                this.scoreTextEl.textContent = "—";
                this.scoreTextEl.setAttribute("fill", scaleColor);
                this.unitTextEl.style.display = isClosedLoop ? "" : "none";
                this.unitTextEl.setAttribute("fill", scaleColor);
                this.badgeRectEl.style.display = showBadge && !compact ? "" : "none";
                this.badgeTextEl.style.display = showBadge ? "" : "none";
                this.badgeRectEl.setAttribute("x", "78");
                this.badgeRectEl.setAttribute("width", "84");
                this.badgeRectEl.setAttribute("fill", isHighContrast ? "transparent" : "rgba(148,163,184,0.16)");
                const message = rawVal == null ? "No data" : "Invalid score";
                this.badgeTextEl.textContent = message;
                if (rawVal != null) {
                    this.badgeRectEl.setAttribute("x", "68");
                    this.badgeRectEl.setAttribute("width", "104");
                }
                this.badgeTextEl.setAttribute("fill", scaleColor);
                this.tooltipItems = [
                    { displayName: measureDisplayName, value: message }
                ];
                setDetails();
                this.svg.setAttribute("aria-label", `${measureDisplayName}: ${message}`);
                this.events.renderingFinished(options);
                return;
            }

            const numericVal = rawVal as number;
            const formatted = formatString
                ? valueFormatter.format(numericVal, formatString, false, locale)
                : formatNumberLocale(numericVal, locale, 0, 2, true);
            const scoreText = isNps && !formatString && numericVal > 0 ? "+" + formatted : formatted;

            if (numericVal < minimum || numericVal > maximum) {
                details.push({ displayName: "Outside scale", value: "Marker at " + (numericVal < minimum ? minimum : maximum) });
            }
            if (goal !== undefined) {
                const result = isClosedLoop ? (numericVal <= goal ? "Within target" : "Overdue")
                    : numericVal === goal ? "Met" : numericVal > goal ? "Above" : "Below";
                details.push({ displayName: "Target comparison", value: result });
            }

            let band: Band;
            let label: string;
            let badgeW: number;
            let deg: number;
            let pillD: string;
            let targetRangeText: string;

            if (isClosedLoop) {
                const rawOnMax = this.formattingSettings.closedLoopCard.onTargetMax.value ?? 7;
                const onMax = goal ?? clamp(Number.isFinite(rawOnMax) ? rawOnMax : 7, minDays, maxDays);
                if (goal === undefined && onMax !== rawOnMax) {
                    details.push({ displayName: "Threshold adjusted", value: String(onMax) });
                }

                const clamped = clamp(numericVal, minDays, maxDays);
                const daysToDeg = (v: number) => START_DEG + ((v - minDays) / (maxDays - minDays)) * SWEEP_DEG;
                deg = daysToDeg(clamped);

                if (numericVal <= onMax) {
                    band = "good";
                    label = "On target";
                    badgeW = 84;
                    pillD = arcDeg(daysToDeg(minDays), daysToDeg(onMax));
                    targetRangeText = `${minDays}–${onMax} Days`;
                } else {
                    band = "bad";
                    label = "Off target";
                    badgeW = 88;
                    pillD = arcDeg(daysToDeg(onMax), daysToDeg(maxDays));
                    targetRangeText = `> ${onMax} Days (max ${maxDays})`;
                }
            } else if (isNps && goal !== undefined) {
                const angle = (value: number) => START_DEG + ((clamp(value, -100, 100) + 100) / 200) * SWEEP_DEG;
                deg = angle(numericVal);
                const matched = numericVal === goal;
                const above = numericVal > goal;
                band = matched ? "okay" : above ? "good" : "bad";
                label = matched ? "On target" : above ? "Above target" : "Off target";
                badgeW = above ? 104 : 88;
                pillD = matched ? arcDeg(angle(goal - 1), angle(goal + 1))
                    : above ? arcDeg(angle(goal), angle(100)) : arcDeg(angle(-100), angle(goal));
                targetRangeText = (matched ? "= " : above ? "> " : "< ") + displayMeasure(target, locale);
            } else if (isNps) {
                const saved = this.formattingSettings.npsThresholdsCard;
                const off = saved.offTargetMax.value;
                const on = saved.onTargetMax.value;
                const offMax = clamp(Number.isFinite(off) ? off : 18, -100, 98);
                const onMax = clamp(Number.isFinite(on) ? on : 29, offMax + 1, 99);
                if (offMax !== saved.offTargetMax.value || onMax !== saved.onTargetMax.value) {
                    details.push({ displayName: "Thresholds adjusted", value: offMax + " / " + onMax });
                }
                const clamped = clamp(numericVal, -100, 100);
                const npsToDeg = (v: number) => START_DEG + ((v + 100) / 200) * SWEEP_DEG;
                deg = npsToDeg(clamped);

                if (numericVal <= offMax) {
                    band = "bad";
                    label = "Off target";
                    badgeW = 88;
                    pillD = arcDeg(npsToDeg(-100), npsToDeg(offMax));
                    targetRangeText = `-100 to ${offMax > 0 ? `+${offMax}` : offMax}`;
                } else if (numericVal <= onMax) {
                    band = "okay";
                    label = "On target";
                    badgeW = 84;
                    pillD = arcDeg(npsToDeg(offMax), npsToDeg(onMax));
                    targetRangeText = `> ${offMax} to ${onMax}`;
                } else {
                    band = "good";
                    label = "Above target";
                    badgeW = 104;
                    pillD = arcDeg(npsToDeg(onMax), npsToDeg(100));
                    targetRangeText = `> ${onMax} to +100`;
                }
            } else {
                // LTR (0–10) with locked thresholds: 0–6 Detractor, 7–8 Passive, 9–10 Promoter
                const clamped = clamp(numericVal, 0, 10);
                deg = START_DEG + (clamped / 10) * SWEEP_DEG;

                if (numericVal < 7) {
                    band = "bad";
                    label = "Detractor";
                    badgeW = 88;
                    targetRangeText = "0 to <7";
                } else if (numericVal < 9) {
                    band = "okay";
                    label = "Passive";
                    badgeW = 74;
                    targetRangeText = "7 to <9";
                } else {
                    band = "good";
                    label = "Promoter";
                    badgeW = 86;
                    targetRangeText = "9–10";
                }
                // Extend the integer artwork to the marker for fractional scores near a boundary.
                pillD = band === "bad" ? arcDeg(START_DEG, Math.max(293.2, deg))
                    : band === "okay" ? arcDeg(312.8, Math.max(337.2, deg))
                    : this.ltrPills.good;
            }

            const baseHex = band === "good" ? goodHex : band === "okay" ? okayHex : badHex;
            const pair: ColorPair = isHighContrast
                ? {
                    dot: palette.foreground.value,
                    arc: palette.foreground.value,
                    text: palette.foreground.value,
                    badgeBg: "transparent"
                }
                : buildColorPair(baseHex, isDark);

            const [mx, my] = ptDeg(deg);

            this.activePath.style.display = "";
            this.activePath.setAttribute("d", pillD);
            this.activePath.setAttribute("stroke", pair.arc);

            this.markerEl.style.display = "";
            this.markerEl.setAttribute("cx", mx.toFixed(2));
            this.markerEl.setAttribute("cy", my.toFixed(2));
            this.markerEl.setAttribute("fill", pair.dot);
            this.markerEl.setAttribute("stroke", isHighContrast ? palette.background.value : "#FFFFFF");

            this.scoreTextEl.textContent = scoreText;
            this.scoreTextEl.setAttribute("fill", pair.text);
            const textWidth = this.scoreTextEl.getComputedTextLength();
            if (textWidth > 118) {
                this.scoreTextEl.setAttribute("font-size", String(scoreSize * 118 / textWidth));
            }

            this.unitTextEl.style.display = isClosedLoop && !/\bdays?\b/i.test(scoreText) ? "" : "none";
            this.unitTextEl.setAttribute("fill", pair.text);

            const bx = (120 - badgeW / 2).toFixed(1);
            this.badgeRectEl.style.display = showBadge && !compact ? "" : "none";
            this.badgeTextEl.style.display = showBadge ? "" : "none";
            this.badgeRectEl.setAttribute("x", bx);
            this.badgeRectEl.setAttribute("width", String(badgeW));
            this.badgeRectEl.setAttribute("fill", pair.badgeBg);
            this.badgeTextEl.textContent = label;
            this.badgeTextEl.setAttribute("fill", pair.text);

            const exactTooltipVal = isClosedLoop && !/\bdays?\b/i.test(scoreText) ? `${scoreText} Days` : scoreText;

            this.tooltipItems = [
                { displayName: measureDisplayName, value: exactTooltipVal },
                { displayName: "Status", value: label }
            ];

            setDetails(targetRangeText);
            this.svg.setAttribute("aria-label", `${measureDisplayName}: ${exactTooltipVal}, ${label}`);

            this.events.renderingFinished(options);
        } catch (error) {
            this.events.renderingFailed(options, String(error));
        }
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        const mode = String(this.formattingSettings.gaugeModeCard.mode.value?.value ?? "ltr");
        this.formattingSettings.npsThresholdsCard.visible = mode === "nps";
        this.formattingSettings.closedLoopCard.visible = mode === "closedLoop";
        return this.formattingSettingsService.buildFormattingModel(this.formattingSettings);
    }
}
