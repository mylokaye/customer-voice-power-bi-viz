/*
 *  Power BI Visualizations
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby granted, free of charge, to any person obtaining a copy
 *  of this software and associated documentation files (the ""Software""), to deal
 *  in the Software without restriction, including without limitation the rights
 *  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *  copies of the Software, and to permit persons to whom the Software is
 *  furnished to do so, subject to the following conditions:
 *
 *  The above copyright notice and this permission notice shall be included in
 *  all copies or substantial portions of the Software.
 *
 *  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 *  THE SOFTWARE.
 */

"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsModel = formattingSettings.Model;
const defaultTextColor = "#374649";

class GaugeCard extends FormattingSettingsCard {
    name = "gauge";
    displayName = "Gauge axis";
    curved = new formattingSettings.ToggleSwitch({
        name: "curved", displayName: "Curved", value: false,
        description: "Extend both ends of the semicircle below its centre."
    });
    autoMinimum = new formattingSettings.ToggleSwitch({
        name: "autoMinimum", displayName: "Auto minimum", value: true
    });
    minimum = new formattingSettings.NumUpDown({
        name: "minimum", displayName: "Minimum", value: null, description: "Enter the lower bound in measure units."
    });
    autoMaximum = new formattingSettings.ToggleSwitch({
        name: "autoMaximum", displayName: "Auto maximum", value: true
    });
    maximum = new formattingSettings.NumUpDown({
        name: "maximum", displayName: "Maximum", value: null, description: "Enter the upper bound in measure units. Enter 1 for 100%."
    });
    accent = new formattingSettings.ColorPicker({
        name: "accent", visible: false, displayName: "Legacy text color", value: { value: defaultTextColor }
    });
    slices = [this.curved, this.autoMinimum, this.minimum, this.autoMaximum, this.maximum, this.accent];
}

class ColorsCard extends FormattingSettingsCard {
    name = "colors";
    displayName = "Colors";
    fill = new formattingSettings.ColorPicker({
        name: "fill", displayName: "Fill color", value: { value: "#0BB6AC" },
        description: "Color from the minimum to the current value.",
        instanceKind: powerbi.VisualEnumerationInstanceKinds.ConstantOrRule
    });
    track = new formattingSettings.ColorPicker({
        name: "track", displayName: "Track color", value: { value: "#E4E7EE" },
        description: "Color of the track beneath the fill.",
        instanceKind: powerbi.VisualEnumerationInstanceKinds.ConstantOrRule
    });
    target = new formattingSettings.ColorPicker({
        name: "target", displayName: "Marker color", value: { value: "#374649" },
        description: "Color of the circular marker at the current value.",
        instanceKind: powerbi.VisualEnumerationInstanceKinds.ConstantOrRule
    });
    slices = [this.fill, this.track, this.target];
}

export class TextCard extends FormattingSettingsCard {
    font = new formattingSettings.FontControl({
        name: "font", displayName: "Font",
        fontFamily: new formattingSettings.FontPicker({ name: "fontFamily", value: "Segoe UI" }),
        fontSize: new formattingSettings.NumUpDown({ name: "fontSize", value: 30 }),
        bold: new formattingSettings.ToggleSwitch({ name: "bold", value: false }),
        italic: new formattingSettings.ToggleSwitch({ name: "italic", value: false }),
        underline: new formattingSettings.ToggleSwitch({ name: "underline", value: false })
    });
    color = new formattingSettings.ColorPicker({
        name: "color", displayName: "Color", value: { value: defaultTextColor },
        instanceKind: powerbi.VisualEnumerationInstanceKinds.ConstantOrRule
    });
    slices: formattingSettings.Slice[] = [this.font, this.color];

    constructor(public name: string, public displayName: string) {
        super();
    }
}

class StatusCard extends TextCard {
    label = new formattingSettings.TextInput({
        name: "statusText", displayName: "Text", value: "Ready", placeholder: "Ready",
        instanceKind: powerbi.VisualEnumerationInstanceKinds.ConstantOrRule
    });

    constructor() {
        super("status", "Status label");
        this.slices.unshift(this.label);
    }
}

const units = [
    { displayName: "Auto", value: "auto" },
    { displayName: "None", value: "none" },
    { displayName: "Thousands", value: "K" },
    { displayName: "Millions", value: "M" },
    { displayName: "Billions", value: "B" },
    { displayName: "Trillions", value: "T" }
];

class CalloutCard extends TextCard {
    displayUnits = new formattingSettings.ItemDropdown({
        name: "displayUnits", displayName: "Display units", items: units, value: units[1]
    });
    decimals = new formattingSettings.NumUpDown({
        name: "decimals", displayName: "Decimal places", value: null,
        description: "Clear to use the measure's precision.",
        options: {
            minValue: { type: powerbi.visuals.ValidatorType.Min, value: 0 },
            maxValue: { type: powerbi.visuals.ValidatorType.Max, value: 15 }
        }
    });

    constructor() {
        super("callout", "Callout value");
        this.font.fontSize.value = 50;
        this.font.bold.value = true;
        this.slices.push(this.displayUnits, this.decimals);
    }
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    gauge = new GaugeCard();
    colors = new ColorsCard();
    callout = new CalloutCard();
    status = new StatusCard();
    cards = [this.gauge, this.colors, this.callout, this.status];
}
