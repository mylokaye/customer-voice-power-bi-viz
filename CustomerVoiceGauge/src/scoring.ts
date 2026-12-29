export type ScoreMode = "ltr" | "nps" | "closedLoop";
export type Band = "good" | "okay" | "bad";

interface Scale {
    minimum: number;
    maximum: number;
    adjusted: boolean;
}

export interface Classification {
    band: Band;
    from: number;
    to: number;
    adjustedThresholds?: number[];
}

export function scaleFor(mode: ScoreMode, minDays: number, maxDays: number): Scale {
    if (mode === "ltr") return { minimum: 0, maximum: 10, adjusted: false };
    if (mode === "nps") return { minimum: -100, maximum: 100, adjusted: false };
    const minimum = Math.max(0, Number.isFinite(minDays) ? minDays : 0);
    const maximum = Math.max(minimum + 1, Number.isFinite(maxDays) ? maxDays : 14);
    return { minimum, maximum, adjusted: minimum !== minDays || maximum !== maxDays };
}

// Classify the original score. Only the marker position is constrained by the scale.
export function classifyScore(mode: ScoreMode, value: number, scale: Scale, goal: number | undefined,
    thresholds: { offMax: number; onMax: number; days: number }): Classification {
    const { minimum, maximum } = scale;
    if (mode === "ltr") {
        if (value < 7) return { band: "bad", from: minimum, to: 7 };
        if (value < 9) return { band: "okay", from: 7, to: 9 };
        return { band: "good", from: 9, to: maximum };
    }
    const { offMax, onMax, days } = thresholds;
    if (mode === "closedLoop") {
        const limit = goal ?? Math.min(maximum, Math.max(minimum, Number.isFinite(days) ? days : 7));
        const adjustedThresholds = goal === undefined && limit !== days ? [limit] : undefined;
        return value <= limit
            ? { band: "good", from: minimum, to: limit, adjustedThresholds }
            : { band: "bad", from: limit, to: maximum, adjustedThresholds };
    }
    if (goal !== undefined) {
        if (value === goal) return { band: "okay", from: goal, to: goal };
        return value > goal ? { band: "good", from: goal, to: maximum }
            : { band: "bad", from: minimum, to: goal };
    }
    // Reserve at least one point for each of the two higher bands.
    const off = Math.min(maximum - 2, Math.max(minimum, Number.isFinite(offMax) ? offMax : 18));
    const on = Math.min(maximum - 1, Math.max(off + 1, Number.isFinite(onMax) ? onMax : 29));
    const adjustedThresholds = off !== offMax || on !== onMax ? [off, on] : undefined;
    if (value <= off) return { band: "bad", from: minimum, to: off, adjustedThresholds };
    if (value <= on) return { band: "okay", from: off, to: on, adjustedThresholds };
    return { band: "good", from: on, to: maximum, adjustedThresholds };
}
