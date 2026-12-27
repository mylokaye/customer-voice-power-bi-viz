"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;
import VisualEnumerationInstanceKinds = powerbi.VisualEnumerationInstanceKinds;

const modeOptions: powerbi.IEnumMember[] = [
    { displayName: "LTR (0–10)", value: "ltr" },
    { displayName: "NPS (-100 to +100)", value: "nps" },
    { displayName: "Closed loop (Days)", value: "closedLoop" }
];

const surfaceThemeOptions: powerbi.IEnumMember[] = [
    { displayName: "Auto", value: "auto" },
    { displayName: "Light", value: "light" },
    { displayName: "Dark", value: "dark" }
];

class GaugeModeCardSettings extends FormattingSettingsCard {
    mode = new formattingSettings.ItemDropdown({
        name: "mode",
        displayName: "Visual mode",
        items: modeOptions,
        value: modeOptions[0]
    });

    surfaceTheme = new formattingSettings.ItemDropdown({
        name: "surfaceTheme",
        displayName: "Card surface",
        items: surfaceThemeOptions,
        value: surfaceThemeOptions[0]
    });

    fontFamily = new formattingSettings.FontPicker({
        name: "fontFamily",
        displayName: "Font",
        value: "Inter"
    });

    showScaleLabels = new formattingSettings.ToggleSwitch({
        name: "showScaleLabels",
        displayName: "Show min/max labels",
        value: true
    });

    showBadge = new formattingSettings.ToggleSwitch({
        name: "showBadge",
        displayName: "Show status pill",
        value: true
    });

    name: string = "gaugeMode";
    displayName: string = "Gauge settings";
    slices: Array<FormattingSettingsSlice> = [
        this.mode,
        this.surfaceTheme,
        this.fontFamily,
        this.showScaleLabels,
        this.showBadge
    ];
}

class NpsThresholdsCardSettings extends FormattingSettingsCard {
    offTargetMax = new formattingSettings.NumUpDown({
        name: "offTargetMax",
        displayName: "Off target max (Red)",
        description: "Scores from -100 up to this value are shown as Off target.",
        value: 18,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: -100 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 98 }
        }
    });

    onTargetMax = new formattingSettings.NumUpDown({
        name: "onTargetMax",
        displayName: "On target max (Yellow)",
        description: "Scores above Off target up to this value are On target; higher scores are Above target.",
        value: 29,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: -99 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 99 }
        }
    });

    name: string = "npsThresholds";
    displayName: string = "NPS thresholds";
    slices: Array<FormattingSettingsSlice> = [
        this.offTargetMax,
        this.onTargetMax
    ];
}

class ClosedLoopCardSettings extends FormattingSettingsCard {
    minDays = new formattingSettings.NumUpDown({
        name: "minDays",
        displayName: "Min days",
        value: 0,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 }
        }
    });

    maxDays = new formattingSettings.NumUpDown({
        name: "maxDays",
        displayName: "Max days",
        value: 14,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 1 }
        }
    });

    onTargetMax = new formattingSettings.NumUpDown({
        name: "onTargetMax",
        displayName: "On target max (Green)",
        description: "Days up to this value are On target (Green); higher days are Off target (Red).",
        value: 7,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 }
        }
    });

    name: string = "closedLoopSettings";
    displayName: string = "Closed loop settings";
    slices: Array<FormattingSettingsSlice> = [
        this.minDays,
        this.maxDays,
        this.onTargetMax
    ];
}

class ColorsCardSettings extends FormattingSettingsCard {
    goodColor = new formattingSettings.ColorPicker({
        name: "goodColor",
        displayName: "Good (Promoter / Above / On target)",
        value: { value: "#4EA680" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    okayColor = new formattingSettings.ColorPicker({
        name: "okayColor",
        displayName: "Okay (Passive / NPS On target)",
        value: { value: "#D69E36" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    badColor = new formattingSettings.ColorPicker({
        name: "badColor",
        displayName: "Bad (Detractor / Off target)",
        value: { value: "#DF7A7A" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    name: string = "colors";
    displayName: string = "Colors";
    slices: Array<FormattingSettingsSlice> = [
        this.goodColor,
        this.okayColor,
        this.badColor
    ];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    gaugeModeCard = new GaugeModeCardSettings();
    npsThresholdsCard = new NpsThresholdsCardSettings();
    closedLoopCard = new ClosedLoopCardSettings();
    colorsCard = new ColorsCardSettings();

    cards = [
        this.gaugeModeCard,
        this.npsThresholdsCard,
        this.closedLoopCard,
        this.colorsCard
    ];
}
