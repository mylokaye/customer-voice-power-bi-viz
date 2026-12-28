import type { Measure } from "./measures";

export function responseMix(fields: Measure[], multiple: boolean) {
    if (fields.some(field => !field)) return { error: "missing" } as const;
    if (multiple && fields.some(field => field.value === undefined)) return { error: "multiple" } as const;
    const counts = fields.map(field => field.value ?? 0);
    if (!counts.every((n): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0)) {
        return { error: "invalid" } as const;
    }
    const total = counts.reduce((sum, n) => sum + n, 0);
    if (!Number.isSafeInteger(total)) return { error: "invalid" } as const;
    return { counts, total, nps: total ? (counts[2] - counts[0]) * 100 / total : null };
}

// Only the two outside ends are rounded. Limit each half-gap so small
// nonzero groups keep an interactive area even at maximum spacing.
export function mixPaths(counts: number[], total: number, gap: number) {
    const point = (angle: number, radius: number) => {
        const rad = angle * Math.PI / 180;
        return [120 + radius * Math.cos(rad), 112 + radius * Math.sin(rad)].join(" ");
    };
    let sum = 0;
    return counts.map(count => {
        if (!count) return "";
        const first = sum === 0;
        const inset = Math.min(Math.max(0, Math.min(8, gap)) / 2, 55 * count / total);
        const start = 160 + 220 * sum / total + (first ? 0 : inset);
        sum += count;
        const last = sum === total;
        const end = 160 + 220 * sum / total - (last ? 0 : inset);
        const large = end - start > 180 ? 1 : 0;
        return `M ${point(start, 87)} A 87 87 0 ${large} 1 ${point(end, 87)} ` +
            `${last ? "A 11 11 0 0 1" : "L"} ${point(end, 65)} ` +
            `A 65 65 0 ${large} 0 ${point(start, 65)} ` +
            `${first ? "A 11 11 0 0 1" : "L"} ${point(start, 87)} Z`;
    });
}
