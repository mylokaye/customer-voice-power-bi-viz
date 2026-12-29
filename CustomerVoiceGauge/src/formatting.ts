import { valueFormatter } from "powerbi-visuals-utils-formattingutils";
import { clamp, formatNumberLocale } from "./numbers";
import type { Classification, ScoreMode } from "./scoring";

// Both NPS centres use the same precision. Callout overrides leave tooltip and
// accessible summary precision intact, including a bound measure's model format.
export function formatScore(value: number, mode: ScoreMode, locale: string, format: string | undefined,
    decimals: number | null, displayUnits?: string | number) {
    const precision = decimals == null ? undefined : clamp(Math.round(decimals), 0, 10);
    const units = displayUnits === "auto" ? Math.max(1, Math.abs(value)) : Number(displayUnits) || 1;
    const sign = mode === "nps" && !format && value > 0 ? "+" : "";
    const summary = sign + (format ? valueFormatter.format(value, format, false, locale)
        : formatNumberLocale(value, locale, 0, 2, true));
    if (units === 1 && precision === undefined) return { summary, callout: summary };
    const callout = units === 1 && !format && mode === "nps"
        ? formatNumberLocale(value, locale, precision, precision, true)
        : valueFormatter.create({ value: units, format: format || "0.##", cultureSelector: locale, precision }).format(value);
    return { summary, callout: sign + callout };
}

export function describeBand(mode: ScoreMode, { band, from, to }: Classification,
    text: (key: string, fallback: string) => string, number: (value: number) => string,
    days: string, target?: string) {
    const separator = text("Gauge_to", "to");
    if (mode === "ltr") {
        if (band === "bad") return { label: text("Gauge_Detractor", "Detractor"), badgeWidth: 88, range: `${from} ${separator} <${to}` };
        if (band === "okay") return { label: text("Gauge_Passive", "Passive"), badgeWidth: 74, range: `${from} ${separator} <${to}` };
        return { label: text("Gauge_Promoter", "Promoter"), badgeWidth: 86, range: `${from}–${to}` };
    }
    const offTarget = text("Gauge_Offtarget", "Off target");
    const onTarget = text("Gauge_Ontarget", "On target");
    if (mode === "closedLoop") {
        return band === "good"
            ? { label: onTarget, badgeWidth: 84, range: `${number(from)}–${number(to)} ${days}` }
            : { label: offTarget, badgeWidth: 88, range: `> ${number(from)} ${days} (≤ ${number(to)})` };
    }
    const label = band === "bad" ? offTarget : band === "okay" ? onTarget : text("Gauge_Abovetarget", "Above target");
    let range: string;
    if (target !== undefined) {
        range = (band === "okay" ? "= " : band === "good" ? "> " : "< ") + target;
    } else if (band === "bad") {
        range = `-100 ${separator} ${to > 0 ? "+" : ""}${number(to)}`;
    } else {
        range = `> ${number(from)} ${separator} ${band === "good" ? "+100" : number(to)}`;
    }
    return { label, range, badgeWidth: band === "good" ? 104 : band === "okay" && target === undefined ? 84 : 88 };
}
