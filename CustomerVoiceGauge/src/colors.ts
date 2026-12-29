import { clamp } from "./numbers";

interface ColorPair {
    dot: string;
    arc: string;
    text: string;
    badgeBg: string;
}

export function normalizeHex(input: string | undefined, fallback: string): string {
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

export function buildColorPair(baseHex: string, isDark: boolean): ColorPair {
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

export function isDarkColor(hex: string): boolean {
    return relLuminance(hexToRgb(hex)) < 0.18;
}

export function outlineColor(hex: string): string {
    return relLuminance(hexToRgb(hex)) > 0.18 ? "#0F172A" : "#FFFFFF";
}
