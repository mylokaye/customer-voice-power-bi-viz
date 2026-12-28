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

import { mixPaths, responseMix } from "./mix";
import { displayMeasure, measureFormat, readMeasures, validTarget } from "./measures";
import { labelFont, numberFont, TextCard, VisualFormattingSettingsModel } from "./settings";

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
    private readonly targetOutline = createSvgEl("line", {
        x1: String(ARC_R - 13), x2: String(ARC_R + 13), "stroke-linecap": "round"
    });
    private readonly targetLine = this.targetOutline.cloneNode(false) as SVGLineElement;
    private readonly targetGroup = createSvgEl("g", { "aria-hidden": "true" });
    private markerEl: SVGCircleElement;
    private scoreTextEl: SVGTextElement;
    private unitTextEl: SVGTextElement;
    private badgeRectEl: SVGRectElement;
    private badgeTextEl: SVGTextElement;

    private identities: powerbi.extensibility.ISelectionId[] = [];
    private readonly mixLayer = createSvgEl("g", {});
    private readonly segmentTips = new Map<SVGPathElement, VisualTooltipDataItem[]>();
    private resetHover: () => void;
    private tooltipItems: VisualTooltipDataItem[] = [];
    private isLandingPageOn: boolean = false;
    private readonly localization: powerbi.extensibility.ILocalizationManager;

    private text(key: string, fallback: string): string {
        const translated = this.localization?.getDisplayName(key);
        return translated && translated !== key ? translated : fallback;
    }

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
        this.localization = this.host.createLocalizationManager?.();
        this.formattingSettingsService = new FormattingSettingsService(this.localization);
        this.formattingSettings = new VisualFormattingSettingsModel();

        this.root = document.createElement("div");
        this.root.className = "ltr-nps-gauge-root";
        this.root.lang = this.host.locale || "en-US";
        options.element.appendChild(this.root);

        const interactive = () => this.host.hostCapabilities?.allowInteractions !== false;
        // Native Power BI right-click context menu
        this.root.addEventListener("contextmenu", (event: MouseEvent) => {
            if (!interactive()) return;
            event.preventDefault();
            const point = this.mixLayer.contains(event.target as Node) || [this.targetOutline, this.targetLine, this.trackPath, this.activePath, this.markerEl, this.scoreTextEl, this.unitTextEl,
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
            "aria-label": "Customer Voice Gauge"
        });

        // Native Power BI Tooltips (supports default & Report Page Tooltips)
        let tooltipOpen = false;
        let segment: SVGPathElement;
        const tips = () => this.segmentTips.get(segment) ?? this.tooltipItems;
        const show = (x: number, y: number) => {
            if (!interactive() || !this.formattingSettings.tooltipSettings.show.value || !this.tooltipItems.length || !this.host.tooltipService.enabled()) return;
            tooltipOpen = true;
            this.host.tooltipService.show({
                dataItems: tips(), identities: this.identities,
                coordinates: [x, y], isTouchEvent: false
            });
        };
        const hide = () => {
            if (!tooltipOpen) return;
            tooltipOpen = false;
            if (interactive()) this.host.tooltipService.hide({ immediately: true, isTouchEvent: false });
        };
        const highlight = (current?: SVGPathElement) => {
            segment = current;
            const fade = current && this.formattingSettings.mix.highlight.value && !this.host.colorPalette.isHighContrast;
            this.segmentTips.forEach((_, path) => {
                path.style.opacity = fade && current !== path ? "0.45" : "1";
            });
        };
        this.resetHover = () => {
            hide();
            highlight();
        };
        this.svg.addEventListener("mouseover", event => {
            if (!interactive()) return;
            const target = event.target as SVGPathElement;
            const next = this.segmentTips.has(target) ? target : undefined;
            if (next === segment && event.relatedTarget instanceof Node && this.svg.contains(event.relatedTarget)) return;
            hide();
            highlight(next);
            show(event.clientX, event.clientY);
        });
        this.svg.addEventListener("mousemove", event => {
            if (!tooltipOpen || !interactive() || !this.formattingSettings.tooltipSettings.show.value || !this.tooltipItems.length || !this.host.tooltipService.enabled()) return;
            this.host.tooltipService.move({
                dataItems: tips(), identities: this.identities,
                coordinates: [event.clientX, event.clientY], isTouchEvent: false
            });
        });
        this.svg.addEventListener("mouseleave", this.resetHover);
        const showFromKeyboard = () => {
            const rect = this.scoreTextEl.getBoundingClientRect();
            show(rect.right, rect.top);
        };
        this.svg.addEventListener("focus", () => {
            if (this.svg.matches(":focus-visible")) showFromKeyboard();
        });
        this.svg.addEventListener("blur", this.resetHover);
        this.svg.addEventListener("keydown", event => {
            if (event.key === "Escape") this.resetHover();
            if (this.segmentTips.size && interactive() && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
                event.preventDefault();
                const paths = [...this.segmentTips.keys()];
                const index = paths.indexOf(segment);
                const step = event.key === "ArrowRight" ? 1 : -1;
                const next = paths[((index < 0 && step < 0 ? 0 : index) + step + paths.length) % paths.length];
                hide();
                highlight(next);
                const rect = next.getBoundingClientRect();
                show(rect.right, rect.top);
            }
            if (event.key === "Enter" && !event.repeat) {
                this.resetHover();
                showFromKeyboard();
            }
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
        this.svg.appendChild(this.mixLayer);

        this.activePath = createSvgEl("path", {
            d: "",
            fill: "none",
            "stroke-width": "22",
            "stroke-linecap": "round"
        });
        this.svg.appendChild(this.activePath);
        // Keep the current score dot on top when both values coincide.
        this.targetGroup.append(this.targetOutline, this.targetLine);
        this.svg.appendChild(this.targetGroup);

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
            "font-size": "30",
            "font-weight": "400",
            "letter-spacing": "-0.02em"
        });
        this.scoreTextEl.style.fontVariantNumeric = "tabular-nums";
        this.svg.appendChild(this.scoreTextEl);

        this.unitTextEl = createSvgEl("text", {
            x: "120",
            y: "117",
            "text-anchor": "middle",
            "font-size": "12",
            "font-weight": "500",
            "fill-opacity": "0.78"
        });
        this.unitTextEl.textContent = this.text("Gauge_Days", "Days");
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
            "font-weight": "500"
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
        title.textContent = "Customer Voice Gauge";
        container.appendChild(title);

        const hint = document.createElement("div");
        hint.className = "landing-hint";
        hint.textContent = this.text("Gauge_LandingHint", "Choose a mode in Format visual. Add a score or the three response counts for NPS or NPS Mix.");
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

    private countError(reason: ReturnType<typeof responseMix>["error"]): string {
        if (!reason) return "";
        const errors = {
            missing: this.text("Mix_AddCounts", "Add three counts"),
            multiple: this.text("Gauge_SelectOne", "Select one value"),
            invalid: this.text("Mix_InvalidCounts", "Invalid counts")
        };
        return errors[reason];
    }

    private renderMix(data: ReturnType<typeof readMeasures>, dark: boolean, compact: boolean, scoreSize: number) {
        const { mix, callout, statusLabel, gaugeModeCard } = this.formattingSettings;
        const palette = this.host.colorPalette;
        const contrast = palette.isHighContrast;
        const locale = this.host.locale || "en-US";
        const result = responseMix(data.counts, data.multiple);
        const responses = this.text("Mix_Responses", "Responses");
        const names = ["Detractors", "Passives", "Promoters"].map(name => this.text("Mix_" + name, name));
        const error = this.countError(result.error);
        const total = result.total ?? 0;
        const counts = result.counts ?? [0, 0, 0];
        const countText = total.toLocaleString(locale);
        const score = result.nps == null ? "—" : result.nps.toLocaleString(locale, {
            maximumFractionDigits: 1, signDisplay: "exceptZero"
        });
        const useNps = mix.centre.value?.value === "nps";
        const caption = error || (useNps ? "NPS" : responses);
        const value = error ? "—" : useNps ? score : countText;
        const showValue = callout.show.value && (useNps || mix.showCount.value);
        const showBadge = Boolean(error) || (showValue && gaugeModeCard.showBadge.value);
        for (const el of [this.activePath, this.targetGroup, this.markerEl, this.unitTextEl,
            this.minLabelEl, this.maxLabelEl]) el.style.display = "none";
        this.trackPath.style.display = total ? "none" : "";
        this.trackPath.setAttribute("stroke", contrast ? palette.foreground.value : "#94A3B8");
        this.trackPath.setAttribute("stroke-opacity", "0.25");
        this.scoreTextEl.style.display = showValue ? "" : "none";
        this.scoreTextEl.setAttribute("y", "112");
        this.scoreTextEl.textContent = value;
        this.scoreTextEl.setAttribute("fill", contrast ? palette.foreground.value :
            normalizeHex(callout.color.value?.value, dark ? "#F6F8FC" : "#232A36"));
        const fit = (el: SVGTextElement, size: number, limit: number) => {
            el.setAttribute("font-size", String(size));
            const fitted = size * limit / Math.max(limit, el.getComputedTextLength());
            el.setAttribute("font-size", String(fitted));
            return fitted;
        };
        fit(this.scoreTextEl, scoreSize, 118);
        this.badgeTextEl.style.display = showBadge ? "" : "none";
        this.badgeRectEl.style.display = showBadge && !compact ? "" : "none";
        this.badgeTextEl.textContent = caption;
        const size = fit(this.badgeTextEl, clamp(statusLabel.font.fontSize.value + (compact ? 2 : 0), 8, 17), 108);
        // Keep the short badge centred with consistent side padding.
        const width = Math.max(this.badgeTextEl.getComputedTextLength(), Math.min(108, caption.length * size * 0.59)) + 24;

        this.badgeTextEl.setAttribute("y", String(138 + size * 0.34));
        this.badgeRectEl.setAttribute("width", String(width));
        this.badgeRectEl.setAttribute("x", String(120 - width / 2));
        this.badgeRectEl.setAttribute("stroke", contrast ? palette.foreground.value : "none");
        this.badgeRectEl.setAttribute("fill", contrast ? palette.background.value : dark ? "#343C4A" : "#EEF1F6");
        this.badgeTextEl.setAttribute("fill", contrast ? palette.foreground.value :
            normalizeHex(statusLabel.color.value?.value, dark ? "#E2E8F0" : "#606C80"));

        if (data.drillTable && total) this.identities = [this.host.createSelectionIdBuilder()
            .withTable(data.drillTable, 0).createSelectionId()];
        const extras = data.extras.map(m => ({ displayName: m.column.displayName,
            value: displayMeasure(m, locale, this.text("Gauge_Nodata", "No data")) }));
        const colors = [mix.detractors, mix.passives, mix.promoters];
        const items = counts.map((n, i) => {
            const percent = total && mix.showPercent.value
                ? " (" + (n / total).toLocaleString(locale, { style: "percent", maximumFractionDigits: 1 }) + ")" : "";
            return { displayName: names[i], value: n.toLocaleString(locale) + percent };
        });
        this.tooltipItems = error ? [{ displayName: "NPS Mix", value: error }] :
            [{ displayName: responses, value: countText }, { displayName: "NPS", value: score }, ...extras];
        this.svg.setAttribute("aria-label", "NPS Mix: " + (error || countText + " " + responses + ", NPS " + score));
        this.svg.setAttribute("aria-description", error ? "" : items.map(i => i.displayName + ": " + i.value).join(", "));
        const paths = mixPaths(counts, total, contrast ? Math.max(1, mix.gap.value) : mix.gap.value);
        paths.forEach((d, i) => {
            if (!d) return;
            const path = createSvgEl("path", { d, fill: contrast ? palette.foreground.value : colors[i].value.value });
            this.mixLayer.appendChild(path);
            this.segmentTips.set(path, [items[i], ...extras]);
        });
    }

    public update(options: VisualUpdateOptions): void {
        this.events.renderingStarted(options);

        try {
            const dataView = options.dataViews && options.dataViews[0];
            this.formattingSettings = this.formattingSettingsService.populateFormattingSettingsModel(
                VisualFormattingSettingsModel,
                dataView
            );

            if (this.localization) this.formattingSettings.localizeOptions(this.localization);
            const mode = String(this.formattingSettings.gaugeModeCard.mode.value?.value ?? "ltr");
            const isNps = mode === "nps";
            const isClosedLoop = mode === "closedLoop";
            const palette = this.host.colorPalette;
            const gauge = this.formattingSettings.gaugeModeCard;
            const surface = gauge.surfaceTheme.value?.value ?? "auto";
            const background = normalizeHex(palette.background?.value, "#FFFFFF");
            const isDark = surface === "dark" ||
                (surface === "auto" && relLuminance(hexToRgb(background)) < 0.18);
            this.root.style.setProperty("--gauge-font", gauge.fontFamily.value || labelFont);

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
            const scoreSize = clamp(this.formattingSettings.callout.font.fontSize.value + (compact ? 4 : expanded ? -4 : 0)
                - (isClosedLoop ? 2 : 0), 8, expanded ? (isClosedLoop ? 36 : 38) : 56);
            const showScale = !compact && Boolean(gauge.showScaleLabels.value);
            // The arc spans x=33..207 and starts at y=25. Keep eight units
            // around it, including room for the widest target outline.
            // Reserve the same scale row for Mix even though it has no endpoint labels.
            this.svg.setAttribute("viewBox", showScale ? "25 17 190 154" : "25 17 190 141");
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
            const { callout, statusLabel, scaleLabels, marker } = this.formattingSettings;
            const objects = dataView?.metadata?.objects;
            const styleText = (element: SVGTextElement, card: TextCard) => {
                const font = card.font;
                if (objects?.[card.name]?.fontFamily == null && objects?.gaugeMode?.fontFamily != null) {
                    font.fontFamily.value = gauge.fontFamily.value;
                }
                element.style.fontFamily = font.fontFamily.value || (card === statusLabel ? labelFont : numberFont);
                element.style.fontWeight = font.bold.value ? "600" : "500";
                element.style.fontStyle = font.italic.value ? "italic" : "normal";
                element.style.textDecoration = font.underline.value ? "underline" : "none";
            };
            styleText(this.scoreTextEl, callout);
            styleText(this.badgeTextEl, statusLabel);
            styleText(this.minLabelEl, scaleLabels);
            styleText(this.maxLabelEl, scaleLabels);
            this.scoreTextEl.style.display = callout.show.value ? "" : "none";
            this.markerEl.setAttribute("r", String(clamp(marker.radius.value, 2, 10)));
            const ink = (custom: string, standard: string) => isHighContrast ? palette.foreground.value
                : normalizeHex(custom, standard);
            this.identities = [];
            // Show onboarding landing page when no Score field is bound
            this.resetHover();
            this.segmentTips.clear();
            this.mixLayer.replaceChildren();
            this.trackPath.style.display = "";
            const data = readMeasures(dataView);
            if (mode === "mix") {
                this.handleLandingPage(true);
                this.renderMix(data, isDark, compact, scoreSize);
                this.events.renderingFinished(options);
                return;
            }
            const { score, target, extras, drillTable, needsSelection } = data;
            // A bound Score owns the result, including intentional BLANKs.
            const derived = isNps && !score && data.counts.some(Boolean)
                ? responseMix(data.counts, data.multiple) : undefined;
            if (this.handleLandingPage(Boolean(score || derived))) {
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

            const scoreColumn = score?.column;
            const measureDisplayName = derived ? "NPS" : scoreColumn.displayName || this.text("Gauge_Score", "Score");
            const formatString = derived ? undefined : measureFormat(scoreColumn);
            const rawVal = derived ? derived.nps : score.value;
            const minimum = isClosedLoop ? minDays : isNps ? -100 : 0;
            const maximum = isClosedLoop ? maxDays : isNps ? 100 : 10;
            const goal = validTarget(target, minimum, maximum);
            const locale = this.host.locale || "en-US";
            const number = (value: number) => formatNumberLocale(value, locale, 0, 10, false);
            const details: VisualTooltipDataItem[] = [];
            if (target) {
                const name = target.column.displayName || this.text("Gauge_Target", "Target");
                const text = displayMeasure(target, locale, this.text("Gauge_Nodata", "No data"));
                const fallback = goal === undefined ? " (" + this.text("Gauge_ignoredusingsavedbands", "ignored, using saved bands") + ")" : "";
                details.push({ displayName: name, value: text + fallback });
            }
            const hasValue = typeof rawVal === "number" && Number.isFinite(rawVal);

            const targetStyle = this.formattingSettings.targetMarker;
            const showTarget = hasValue && goal !== undefined && targetStyle.show.value;
            this.targetGroup.style.display = showTarget ? "" : "none";
            if (showTarget) {
                const angle = START_DEG + (goal - minimum) / (maximum - minimum) * SWEEP_DEG;
                this.targetGroup.setAttribute("transform", `translate(${ARC_CX} ${ARC_CY}) rotate(${angle})`);
                const thickness = clamp(targetStyle.thickness.value, 1, 6);
                const stroke = ink(targetStyle.color.value?.value, isDark ? "#F1F5F9" : "#334155");
                const outline = relLuminance(hexToRgb(stroke)) > 0.18 ? "#0F172A" : "#FFFFFF";
                this.targetOutline.setAttribute("stroke", isHighContrast ? palette.background.value : outline);
                this.targetOutline.setAttribute("stroke-width", String(thickness + 3));
                this.targetLine.setAttribute("stroke", stroke);
                this.targetLine.setAttribute("stroke-width", String(thickness));
            }

            if (hasValue && drillTable) {
                this.identities = [this.host.createSelectionIdBuilder()
                    .withTable(drillTable, 0).createSelectionId()];
            } else if (hasValue && scoreColumn?.queryName) {
                this.identities = [this.host.createSelectionIdBuilder()
                    .withMeasure(scoreColumn.queryName).createSelectionId()];
            }

            // Scale labels
            this.minLabelEl.textContent = isClosedLoop ? number(minDays) : (isNps ? "-100" : "0");
            this.maxLabelEl.textContent = isClosedLoop ? number(maxDays) : (isNps ? "+100" : "10");
            const scaleColor = isHighContrast
                ? palette.foreground.value
                : (isDark ? "#94A3B8" : "#8A94A6");
            for (const el of [this.minLabelEl, this.maxLabelEl]) {
                el.setAttribute("fill", ink(scaleLabels.color.value?.value, scaleColor));
                el.setAttribute("font-size", String(clamp(scaleLabels.font.fontSize.value, 8, 18)));
                el.setAttribute("y", "163");
            }
            this.minLabelEl.style.display = showScale ? "" : "none";
            this.maxLabelEl.style.display = showScale ? "" : "none";

            const fitBadge = (label: string, minWidth: number) => {
                const size = clamp(statusLabel.font.fontSize.value + (compact ? 2 : 0), 8, 17);
                this.badgeTextEl.textContent = label;
                this.badgeTextEl.setAttribute("font-size", String(size));
                const width = this.badgeTextEl.getComputedTextLength();
                const badgeWidth = clamp(width + 16, minWidth, 132);
                let fitted = size;
                // System fonts can round glyph widths differently at smaller sizes.
                for (let pass = 0; pass < 3; pass++) {
                    const measured = this.badgeTextEl.getComputedTextLength();
                    if (measured <= 116) break;
                    fitted *= 114 / measured;
                    this.badgeTextEl.setAttribute("font-size", String(fitted));
                }
                this.badgeTextEl.setAttribute("font-size", String(fitted));
                this.badgeTextEl.setAttribute("y", String(138 + fitted * 0.34));
                this.badgeRectEl.setAttribute("x", String(120 - badgeWidth / 2));
                this.badgeRectEl.setAttribute("width", String(badgeWidth));
            };
            // Center score & unit positioning
            this.scoreTextEl.setAttribute("y", isClosedLoop ? "101" : "112");
            this.scoreTextEl.setAttribute("font-size", String(scoreSize));

            this.trackPath.setAttribute(
                "stroke",
                isHighContrast ? palette.foreground.value : "rgba(148,163,184,0.24)"
            );
            this.trackPath.setAttribute("stroke-opacity", isHighContrast ? "0.4" : "1");

            this.badgeRectEl.setAttribute("stroke", isHighContrast ? palette.foreground.value : "none");
            const bounds = `${this.text("Gauge_Minimum", "Minimum")} ${this.minLabelEl.textContent}, ${this.text("Gauge_maximum", "maximum")} ${this.maxLabelEl.textContent}`;
            const setDetails = (range?: string) => {
                for (const extra of extras) {
                    details.push({ displayName: extra.column.displayName, value: displayMeasure(extra, locale, this.text("Gauge_Nodata", "No data")) });
                }
                if (range) details.unshift({ displayName: this.text("Gauge_Range", "Range"), value: range });
                this.tooltipItems.push(...details);
                const description = [bounds, ...details.map(item => item.displayName + ": " + item.value)];
                this.svg.setAttribute("aria-description", description.join(". "));
            };
            if (isClosedLoop && (rawMinDays !== minDays || rawMaxDays !== maxDays)) {
                details.push({ displayName: this.text("Gauge_Scaleadjusted", "Scale adjusted"), value: bounds });
            }
            if (!hasValue) {
                this.activePath.style.display = "none";
                this.markerEl.style.display = "none";
                this.scoreTextEl.textContent = "—";
                this.scoreTextEl.setAttribute("fill", scaleColor);
                this.unitTextEl.style.display = callout.show.value && isClosedLoop ? "" : "none";
                this.unitTextEl.setAttribute("fill", scaleColor);
                this.badgeRectEl.style.display = showBadge && !compact ? "" : "none";
                this.badgeTextEl.style.display = showBadge ? "" : "none";
                this.badgeRectEl.setAttribute("x", "78");
                this.badgeRectEl.setAttribute("width", "84");
                this.badgeRectEl.setAttribute("fill", isHighContrast ? "transparent" : "rgba(148,163,184,0.16)");
                const message = derived?.error ? this.countError(derived.error)
                    : needsSelection ? this.text("Gauge_SelectOne", "Select one value")
                    : rawVal == null ? this.text("Gauge_Nodata", "No data") : this.text("Gauge_Invalidscore", "Invalid score");
                fitBadge(message, 84);
                this.badgeTextEl.setAttribute("fill", scaleColor);
                this.tooltipItems = [
                    { displayName: measureDisplayName, value: message }
                ];
                setDetails();
                this.svg.setAttribute("aria-label", `${measureDisplayName}: ${message}`);
                this.events.renderingFinished(options);
                return;
            }

            const to = this.text("Gauge_to", "to");
            const numericVal = rawVal as number;
            const formatted = formatString
                ? valueFormatter.format(numericVal, formatString, false, locale)
                : formatNumberLocale(numericVal, locale, 0, 2, true);
            const scoreText = isNps && !formatString && numericVal > 0 ? "+" + formatted : formatted;

            if (numericVal < minimum || numericVal > maximum) {
                details.push({ displayName: this.text("Gauge_Outsidescale", "Outside scale"), value: this.text("Gauge_Markerat", "Marker at") + " " + (numericVal < minimum ? minimum : maximum) });
            }
            if (goal !== undefined) {
                const result = isClosedLoop ? (numericVal <= goal ? this.text("Gauge_Withintarget", "Within target") : this.text("Gauge_Overdue", "Overdue"))
                    : numericVal === goal ? this.text("Gauge_Met", "Met") : numericVal > goal ? this.text("Gauge_Above", "Above") : this.text("Gauge_Below", "Below");
                details.push({ displayName: this.text("Gauge_Targetcomparison", "Target comparison"), value: result });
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
                    details.push({ displayName: this.text("Gauge_Thresholdadjusted", "Threshold adjusted"), value: number(onMax) });
                }

                const clamped = clamp(numericVal, minDays, maxDays);
                const daysToDeg = (v: number) => START_DEG + ((v - minDays) / (maxDays - minDays)) * SWEEP_DEG;
                deg = daysToDeg(clamped);

                if (numericVal <= onMax) {
                    band = "good";
                    label = this.text("Gauge_Ontarget", "On target");
                    badgeW = 84;
                    pillD = arcDeg(daysToDeg(minDays), daysToDeg(onMax));
                    targetRangeText = `${number(minDays)}–${number(onMax)} ${this.unitTextEl.textContent}`;
                } else {
                    band = "bad";
                    label = this.text("Gauge_Offtarget", "Off target");
                    badgeW = 88;
                    pillD = arcDeg(daysToDeg(onMax), daysToDeg(maxDays));
                    targetRangeText = `> ${number(onMax)} ${this.unitTextEl.textContent} (≤ ${number(maxDays)})`;
                }
            } else if (isNps && goal !== undefined) {
                const angle = (value: number) => START_DEG + ((clamp(value, -100, 100) + 100) / 200) * SWEEP_DEG;
                deg = angle(numericVal);
                const matched = numericVal === goal;
                const above = numericVal > goal;
                band = matched ? "okay" : above ? "good" : "bad";
                label = matched ? this.text("Gauge_Ontarget", "On target") : above ? this.text("Gauge_Abovetarget", "Above target") : this.text("Gauge_Offtarget", "Off target");
                badgeW = above ? 104 : 88;
                pillD = matched ? arcDeg(angle(goal - 1), angle(goal + 1))
                    : above ? arcDeg(angle(goal), angle(100)) : arcDeg(angle(-100), angle(goal));
                targetRangeText = (matched ? "= " : above ? "> " : "< ") + displayMeasure(target, locale, this.text("Gauge_Nodata", "No data"));
            } else if (isNps) {
                const saved = this.formattingSettings.npsThresholdsCard;
                const off = saved.offTargetMax.value;
                const on = saved.onTargetMax.value;
                const offMax = clamp(Number.isFinite(off) ? off : 18, -100, 98);
                const onMax = clamp(Number.isFinite(on) ? on : 29, offMax + 1, 99);
                if (offMax !== saved.offTargetMax.value || onMax !== saved.onTargetMax.value) {
                    details.push({ displayName: this.text("Gauge_Thresholdsadjusted", "Thresholds adjusted"), value: number(offMax) + " / " + number(onMax) });
                }
                const clamped = clamp(numericVal, -100, 100);
                const npsToDeg = (v: number) => START_DEG + ((v + 100) / 200) * SWEEP_DEG;
                deg = npsToDeg(clamped);

                if (numericVal <= offMax) {
                    band = "bad";
                    label = this.text("Gauge_Offtarget", "Off target");
                    badgeW = 88;
                    pillD = arcDeg(npsToDeg(-100), npsToDeg(offMax));
                    targetRangeText = `-100 ${to} ${offMax > 0 ? `+${number(offMax)}` : number(offMax)}`;
                } else if (numericVal <= onMax) {
                    band = "okay";
                    label = this.text("Gauge_Ontarget", "On target");
                    badgeW = 84;
                    pillD = arcDeg(npsToDeg(offMax), npsToDeg(onMax));
                    targetRangeText = `> ${number(offMax)} ${to} ${number(onMax)}`;
                } else {
                    band = "good";
                    label = this.text("Gauge_Abovetarget", "Above target");
                    badgeW = 104;
                    pillD = arcDeg(npsToDeg(onMax), npsToDeg(100));
                    targetRangeText = `> ${number(onMax)} ${to} +100`;
                }
            } else {
                // LTR (0–10) with locked thresholds: 0–6 Detractor, 7–8 Passive, 9–10 Promoter
                const clamped = clamp(numericVal, 0, 10);
                deg = START_DEG + (clamped / 10) * SWEEP_DEG;

                if (numericVal < 7) {
                    band = "bad";
                    label = this.text("Gauge_Detractor", "Detractor");
                    badgeW = 88;
                    targetRangeText = `0 ${to} <7`;
                } else if (numericVal < 9) {
                    band = "okay";
                    label = this.text("Gauge_Passive", "Passive");
                    badgeW = 74;
                    targetRangeText = `7 ${to} <9`;
                } else {
                    band = "good";
                    label = this.text("Gauge_Promoter", "Promoter");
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

            this.markerEl.style.display = marker.show.value ? "" : "none";
            this.markerEl.setAttribute("cx", mx.toFixed(2));
            this.markerEl.setAttribute("cy", my.toFixed(2));
            this.markerEl.setAttribute("fill", ink(marker.color.value?.value, pair.dot));
            this.markerEl.setAttribute("stroke", isHighContrast ? palette.background.value : "#FFFFFF");

            const selection = callout.displayUnits.value?.value;
            const units = selection === "auto" ? Math.max(1, Math.abs(numericVal)) : Number(selection) || 1;
            const precision = callout.decimals.value;
            const customFormat = units > 1 || precision != null;
            const calloutText = customFormat ? valueFormatter.create({
                value: units, format: formatString || "0.##", cultureSelector: locale,
                precision: precision == null ? undefined : clamp(Math.round(precision), 0, 10)
            }).format(numericVal) : formatted;
            this.scoreTextEl.textContent = isNps && !formatString && numericVal > 0 ? "+" + calloutText : calloutText;
            this.scoreTextEl.setAttribute("fill", ink(callout.color.value?.value, pair.text));
            const textWidth = this.scoreTextEl.getComputedTextLength();
            if (textWidth > 118) {
                this.scoreTextEl.setAttribute("font-size", String(scoreSize * 118 / textWidth));
            }

            const hasDays = /\bdays?\b/i.test(scoreText) || scoreText.includes(this.unitTextEl.textContent);
            this.unitTextEl.style.display = callout.show.value && isClosedLoop && !hasDays ? "" : "none";
            this.unitTextEl.setAttribute("fill", ink(callout.color.value?.value, pair.text));

            this.badgeRectEl.style.display = showBadge && !compact ? "" : "none";
            this.badgeTextEl.style.display = showBadge ? "" : "none";

            this.badgeRectEl.setAttribute("fill", pair.badgeBg);
            fitBadge(label, badgeW);
            this.badgeTextEl.setAttribute("fill", ink(statusLabel.color.value?.value, pair.text));

            const exactTooltipVal = isClosedLoop && !hasDays ? `${scoreText} ${this.unitTextEl.textContent}` : scoreText;

            this.tooltipItems = [
                { displayName: measureDisplayName, value: exactTooltipVal },
                { displayName: this.text("Gauge_Status", "Status"), value: label }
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
        const { mix, gaugeModeCard, callout, scaleLabels, marker, targetMarker, colorsCard } = this.formattingSettings;
        mix.visible = mode === "mix";
        mix.showCount.visible = mix.centre.value?.value !== "nps";
        for (const option of [gaugeModeCard.showScaleLabels, callout.displayUnits, callout.decimals,
            scaleLabels, marker, targetMarker, colorsCard]) option.visible = !mix.visible;
        colorsCard.setMode(mode);
        return this.formattingSettingsService.buildFormattingModel(this.formattingSettings);
    }
}
