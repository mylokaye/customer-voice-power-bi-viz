import assert from "node:assert/strict";
import test from "node:test";
import { classifyScore, scaleFor } from "../src/scoring.ts";
import { responseMix } from "../src/mix.ts";

const defaults = { offMax: 18, onMax: 29, days: 7 };
const classify = (mode, value, goal) => classifyScore(mode, value, scaleFor(mode, 0, 14), goal, defaults);

test("LTR uses the raw rating and ignores comparison targets for classification", () => {
    for (const [rating, band] of [[0, "bad"], [6.999, "bad"], [7, "okay"], [8.999, "okay"], [9, "good"], [10, "good"]]) {
        assert.equal(classify("ltr", rating, 8).band, band);
    }
});

test("NPS includes each saved upper threshold and classifies before rounding", () => {
    for (const [score, band] of [[-100, "bad"], [18, "bad"], [18.001, "okay"], [29, "okay"], [29.001, "good"], [100, "good"]]) {
        assert.equal(classify("nps", score).band, band);
    }
});

test("NPS comparisons use the supplied goal even when zero or negative", () => {
    for (const goal of [-20, 0, 30]) {
        assert.equal(classify("nps", goal - 0.01, goal).band, "bad");
        assert.deepEqual(classify("nps", goal, goal), { band: "okay", from: goal, to: goal });
        assert.equal(classify("nps", goal + 0.01, goal).band, "good");
    }
});

test("invalid thresholds preserve a minimum gap and report the adjustments", () => {
    const score = classifyScore("nps", 26, scaleFor("nps", 0, 14), undefined, { ...defaults, offMax: 25, onMax: 20 });
    assert.deepEqual(score, { band: "okay", from: 25, to: 26, adjustedThresholds: [25, 26] });
});

test("Closed loop includes the deadline and respects custom bounds", () => {
    assert.equal(classify("closedLoop", 7).band, "good");
    assert.equal(classify("closedLoop", 7.001).band, "bad");
    assert.equal(classify("closedLoop", 8, 9).band, "good");
    const scale = scaleFor("closedLoop", 3, 2);
    assert.deepEqual(scale, { minimum: 3, maximum: 4, adjusted: true });
    assert.deepEqual(classifyScore("closedLoop", 4, scale, undefined, defaults).adjustedThresholds, [4]);
});

test("response totals distinguish missing, blank, invalid and zero values", () => {
    const mix = values => responseMix(values.map(value => ({ value })), true);
    assert.equal(mix([undefined, 0, 0]).error, "multiple");
    assert.equal(mix([null, 0, 0]).nps, null);
    assert.equal(mix([1, 0, 1]).nps, 0);
    assert.equal(mix([1, 0, 2]).nps, 100 / 3);
    assert.equal(mix([0.5, 1, 2]).error, "invalid");
    assert.equal(mix([0, -1, 2]).error, "invalid");
});
