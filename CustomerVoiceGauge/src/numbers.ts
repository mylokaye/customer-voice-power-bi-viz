export function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

export function formatNumberLocale(val: number, locale: string, minFrac: number, maxFrac: number, useGrouping: boolean): string {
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
