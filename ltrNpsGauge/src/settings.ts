"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;
import VisualEnumerationInstanceKinds = powerbi.VisualEnumerationInstanceKinds;

export const labelFont = '"Segoe UI", system-ui, sans-serif';
export const numberFont = 'DIN, "Segoe UI", system-ui, sans-serif';

const modeOptions = [
    { displayName: "LTR (0–10)", displayNameKey: "Gauge_LTR010", value: "ltr" },
    { displayName: "NPS (-100 to +100)", displayNameKey: "Gauge_NPS100to100", value: "nps" },
    { displayName: "Closed loop (Days)", displayNameKey: "Gauge_ClosedloopDays", value: "closedLoop" },
    { displayName: "NPS Mix", displayNameKey: "Mix_Title", value: "mix" }
];

const surfaceThemeOptions = [
    { displayName: "Auto", displayNameKey: "Gauge_Auto", value: "auto" },
    { displayName: "Light", displayNameKey: "Gauge_Light", value: "light" },
    { displayName: "Dark", displayNameKey: "Gauge_Dark", value: "dark" }
];

class GaugeModeCardSettings extends FormattingSettingsCard {
    mode = new formattingSettings.ItemDropdown({
        name: "mode",
        displayName: "Visual mode", displayNameKey: "Gauge_Visualmode",
        items: modeOptions,
        value: modeOptions[0]
    });

    surfaceTheme = new formattingSettings.ItemDropdown({
        name: "surfaceTheme",
        displayName: "Card surface", displayNameKey: "Gauge_Cardsurface",
        items: surfaceThemeOptions,
        value: surfaceThemeOptions[0]
    });

    fontFamily = new formattingSettings.FontPicker({
        name: "fontFamily",
        displayName: "Font", displayNameKey: "Gauge_Font",
        value: labelFont
    });

    showScaleLabels = new formattingSettings.ToggleSwitch({
        name: "showScaleLabels",
        displayName: "Show min/max labels", displayNameKey: "Gauge_Showminmaxlabels",
        value: true
    });

    showBadge = new formattingSettings.ToggleSwitch({
        name: "showBadge",
        displayName: "Show status pill", displayNameKey: "Gauge_Showstatuspill",
        value: true
    });

    name: string = "gaugeMode";
    displayName: string = "Gauge settings";
    displayNameKey = "Gauge_Gaugesettings";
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
        displayName: "Off target max (Red)", displayNameKey: "Gauge_OfftargetmaxRed",
        description: "Scores from -100 up to this value are shown as Off target.", descriptionKey: "Gauge_NpsOffHelp",
        value: 18,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: -100 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 98 }
        }
    });

    onTargetMax = new formattingSettings.NumUpDown({
        name: "onTargetMax",
        displayName: "On target max (Yellow)", displayNameKey: "Gauge_OntargetmaxYellow",
        description: "Scores above Off target up to this value are On target; higher scores are Above target.", descriptionKey: "Gauge_NpsOnHelp",
        value: 29,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: -99 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 99 }
        }
    });

    name: string = "npsThresholds";
    displayName: string = "NPS thresholds";
    displayNameKey = "Gauge_NPSthresholds";
    slices: Array<FormattingSettingsSlice> = [
        this.offTargetMax,
        this.onTargetMax
    ];
}

class ClosedLoopCardSettings extends FormattingSettingsCard {
    minDays = new formattingSettings.NumUpDown({
        name: "minDays",
        displayName: "Min days", displayNameKey: "Gauge_Mindays",
        value: 0,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 }
        }
    });

    maxDays = new formattingSettings.NumUpDown({
        name: "maxDays",
        displayName: "Max days", displayNameKey: "Gauge_Maxdays",
        value: 14,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 1 }
        }
    });

    onTargetMax = new formattingSettings.NumUpDown({
        name: "onTargetMax",
        displayName: "On target max (Green)", displayNameKey: "Gauge_OntargetmaxGreen",
        description: "Days up to this value are On target (Green); higher days are Off target (Red).", descriptionKey: "Gauge_DaysHelp",
        value: 7,
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 }
        }
    });

    name: string = "closedLoopSettings";
    displayName: string = "Closed loop settings";
    displayNameKey = "Gauge_Closedloopsettings";
    slices: Array<FormattingSettingsSlice> = [
        this.minDays,
        this.maxDays,
        this.onTargetMax
    ];
}

class ColorsCardSettings extends FormattingSettingsCard {
    goodColor = new formattingSettings.ColorPicker({
        name: "goodColor",
        displayName: "Promoter", displayNameKey: "Gauge_Promoter",
        value: { value: "#4EA680" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    okayColor = new formattingSettings.ColorPicker({
        name: "okayColor",
        displayName: "Passive", displayNameKey: "Gauge_Passive",
        value: { value: "#D69E36" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    badColor = new formattingSettings.ColorPicker({
        name: "badColor",
        displayName: "Detractor", displayNameKey: "Gauge_Detractor",
        value: { value: "#DF7A7A" },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });

    setMode(mode: string): void {
        const nps = mode === "nps";
        const days = mode === "closedLoop";
        const label = (picker: formattingSettings.ColorPicker, text: string, key: string) => {
            picker.displayName = text;
            picker.displayNameKey = key;
        };
        if (days) label(this.goodColor, "On target", "Gauge_Ontarget");
        else if (nps) label(this.goodColor, "Above target", "Gauge_Abovetarget");
        else label(this.goodColor, "Promoter", "Gauge_Promoter");

        this.okayColor.visible = !days;
        if (nps) label(this.okayColor, "On target", "Gauge_Ontarget");
        else label(this.okayColor, "Passive", "Gauge_Passive");

        if (nps || days) label(this.badColor, "Off target", "Gauge_Offtarget");
        else label(this.badColor, "Detractor", "Gauge_Detractor");
    }

    name: string = "colors";
    displayName: string = "Colors";
    displayNameKey = "Gauge_Colors";
    slices: Array<FormattingSettingsSlice> = [
        this.goodColor,
        this.okayColor,
        this.badColor
    ];
}

function colorPicker() {
    return new formattingSettings.ColorPicker({
        name: "color", displayName: "Color", displayNameKey: "Gauge_Color", value: { value: null },
        instanceKind: VisualEnumerationInstanceKinds.ConstantOrRule
    });
}

function toggle(name: string, value: boolean) {
    return new formattingSettings.ToggleSwitch({ name, displayName: "Show", displayNameKey: "Gauge_Show", value });
}

function size(name: string, value: number, min: number, max: number) {
    return new formattingSettings.NumUpDown({
        name, displayName: "Size", displayNameKey: "Gauge_Size", value,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: min },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: max }
        }
    });
}

export class TextCard extends FormattingSettingsCard {
    color = colorPicker();
    font: formattingSettings.FontControl;
    slices: FormattingSettingsSlice[] = [];

    constructor(public name: string, public displayName: string, public displayNameKey: string, defaultSize: number, bold: boolean) {
        super();
        this.font = new formattingSettings.FontControl({
            name: "font", displayName: "Font", displayNameKey: "Gauge_Font",
            fontFamily: new formattingSettings.FontPicker({ name: "fontFamily", value: name === "statusLabel" ? labelFont : numberFont }),
            fontSize: size("fontSize", defaultSize, 8, name === "callout" ? 56 : name === "statusLabel" ? 17 : 18),
            bold: toggle("bold", bold), italic: toggle("italic", false), underline: toggle("underline", false)
        });
        this.slices = [this.font, this.color];
    }
}

const units = [
    { displayName: "Measure format", displayNameKey: "Gauge_Measureformat", value: "model" },
    { displayName: "Auto", displayNameKey: "Gauge_Auto", value: "auto" },
    { displayName: "Thousands", displayNameKey: "Gauge_Thousands", value: "1000" },
    { displayName: "Millions", displayNameKey: "Gauge_Millions", value: "1000000" },
    { displayName: "Billions", displayNameKey: "Gauge_Billions", value: "1000000000" }
];

class CalloutCard extends TextCard {
    show = toggle("show", true);
    displayUnits = new formattingSettings.ItemDropdown({
        name: "displayUnits", displayName: "Display units", displayNameKey: "Gauge_Displayunits", items: units, value: units[0]
    });
    decimals = new formattingSettings.NumUpDown({
        name: "decimals", displayName: "Decimal places", displayNameKey: "Gauge_Decimalplaces", value: null,
        options: { minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 10 } }
    });

    constructor() {
        super("callout", "Callout value", "Gauge_Calloutvalue", 40, true);
        this.slices.unshift(this.show);
        this.slices.push(this.displayUnits, this.decimals);
    }
}

class MarkerCard extends FormattingSettingsCard {
    name = "marker";
    displayName = "Marker";
    displayNameKey = "Gauge_Marker";
    show = toggle("show", true);
    radius = size("radius", 6.6, 2, 10);
    color = colorPicker();
    slices = [this.show, this.radius, this.color];
}

class TargetMarkerCard extends FormattingSettingsCard {
    name = "targetMarker";
    displayName = "Target marker";
    displayNameKey = "Gauge_TargetMarker";
    show = toggle("show", true);
    thickness = new formattingSettings.NumUpDown({
        name: "thickness", displayName: "Thickness", displayNameKey: "Gauge_Thickness", value: 3,
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 1 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 6 }
        }
    });
    color = colorPicker();
    slices = [this.show, this.thickness, this.color];
}

const centres = [
    { displayName: "Response count", displayNameKey: "Mix_Count", value: "count" },
    { displayName: "NPS score", displayNameKey: "Mix_NpsScore", value: "nps" }
];

function mixColor(name: string, displayName: string, value: string) {
    return new formattingSettings.ColorPicker({
        name, displayName, displayNameKey: "Mix_" + displayName, value: { value }
    });
}

class MixCard extends FormattingSettingsCard {
    name = "mix";
    displayName = "NPS Mix";
    centre = new formattingSettings.ItemDropdown({
        name: "centre", displayName: "Centre value", displayNameKey: "Mix_Centre",
        items: centres, value: centres[0]
    });
    showCount = new formattingSettings.ToggleSwitch({
        name: "showCount", displayName: "Show response count", displayNameKey: "Mix_ShowCount", value: true
    });
    showPercent = new formattingSettings.ToggleSwitch({
        name: "showPercent", displayName: "Show percentage in tooltip", displayNameKey: "Mix_ShowPercent", value: true
    });
    highlight = new formattingSettings.ToggleSwitch({
        name: "highlight", displayName: "Highlight on hover", displayNameKey: "Mix_Highlight", value: true
    });
    gap = Object.assign(size("gap", 1.2, 0, 8), { displayName: "Segment spacing", displayNameKey: "Mix_Gap" });
    detractors = mixColor("detractors", "Detractors", "#F5B5BC");
    passives = mixColor("passives", "Passives", "#F5DFAF");
    promoters = mixColor("promoters", "Promoters", "#A5E3CB");
    slices = [this.centre, this.showCount, this.showPercent, this.highlight, this.gap,
        this.detractors, this.passives, this.promoters];
}

class TooltipCard extends FormattingSettingsCard {
    name = "tooltipSettings";
    displayName = "Tooltips";
    displayNameKey = "Gauge_Tooltips";
    show = toggle("show", true);
    slices = [this.show];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    mix = new MixCard();
    gaugeModeCard = new GaugeModeCardSettings();
    npsThresholdsCard = new NpsThresholdsCardSettings();
    closedLoopCard = new ClosedLoopCardSettings();
    colorsCard = new ColorsCardSettings();

    callout = new CalloutCard();
    statusLabel = new TextCard("statusLabel", "Status label", "Gauge_Statuslabel", 13, false);
    scaleLabels = new TextCard("scaleLabels", "Scale labels", "Gauge_Scalelabels", 11, false);
    marker = new MarkerCard();
    targetMarker = new TargetMarkerCard();
    tooltipSettings = new TooltipCard();

    localizeOptions(manager: powerbi.extensibility.ILocalizationManager): void {
        for (const dropdown of [this.gaugeModeCard.mode, this.gaugeModeCard.surfaceTheme, this.callout.displayUnits, this.mix.centre]) {
            dropdown.items = dropdown.items.map(item => {
                const key = (item as powerbi.IEnumMember & { displayNameKey: string }).displayNameKey;
                const text = manager.getDisplayName(key);
                return { ...item, displayName: text && text !== key ? text : item.displayName };
            });
            dropdown.value = dropdown.items.find(item => item.value === dropdown.value?.value) ?? dropdown.items[0];
        }
    }

    cards = [
        this.gaugeModeCard, this.mix,
        this.npsThresholdsCard,
        this.closedLoopCard,
        this.colorsCard,
        this.callout, this.statusLabel, this.scaleLabels, this.marker, this.targetMarker, this.tooltipSettings
    ];
}
