/*
*  Power BI Visual CLI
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
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { formattingService, valueFormatter } from "powerbi-visuals-utils-formattingutils";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualEventService = powerbi.extensibility.IVisualEventService;

import { TextCard, VisualFormattingSettingsModel } from "./settings";

export class Visual implements IVisual {
    private readonly canvas = document.createElement("canvas");
    private readonly events: IVisualEventService;
    private readonly formatter = new FormattingSettingsService();
    private settings = new VisualFormattingSettingsModel();
    private readonly locale: string;
    private readonly numbers: Intl.NumberFormat;
    private readonly palette: powerbi.extensibility.ISandboxExtendedColorPalette;

    constructor(options: VisualConstructorOptions) {
        this.events = options.host.eventService;
        this.palette = options.host.colorPalette;
        this.locale = options.host.locale;
        this.numbers = new Intl.NumberFormat(options.host.locale, { maximumFractionDigits: 2 });
        this.canvas.className = "readiness-gauge";
        this.canvas.setAttribute("role", "img");
        options.element.appendChild(this.canvas);
    }

    public update(options: VisualUpdateOptions): void {
        this.events.renderingStarted(options);
        try {
            const view = options.dataViews?.[0];
            this.settings = view
                ? this.formatter.populateFormattingSettingsModel(VisualFormattingSettingsModel, view)
                : new VisualFormattingSettingsModel();
            // Preserve the original shared colour until each section has its own override.
            for (const card of [this.settings.callout, this.settings.status]) {
                if (!view?.metadata?.objects?.[card.name]?.color) {
                    card.color.value = { ...this.settings.gauge.accent.value };
                }
            }
            const columns = view?.metadata?.columns;
            const measure = columns?.find(column => column.roles?.measure) ?? columns?.[0];
            const raw = measure || view?.single ? view?.single?.value : 7;
            const value = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
            this.draw(options.viewport, value, measure?.format);
            this.events.renderingFinished(options);
        } catch (error) {
            this.events.renderingFailed(options, String(error));
        }
    }

    private formatCallout(value: number, format: string, percentage: boolean): string {
        const { displayUnits, decimals } = this.settings.callout;
        const scales = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 };
        const selected = String(displayUnits.value.value);
        const unit = selected === "auto"
            ? Object.keys(scales).find(key => !percentage && Math.abs(value) >= scales[key])
            : selected;
        const suffix = unit && Object.hasOwn(scales, unit) ? unit : "";
        const scaled = suffix ? value / scales[suffix] : value;
        let pattern = format;
        if (decimals.value != null) {
            const digits = Math.max(0, Math.min(15, Math.trunc(decimals.value)));
            pattern = /^[cpnfeg]\d*$/i.test(format || "")
                ? format[0] + digits
                : formattingService.numberFormat.addDecimalsToFormat(format || "0", digits, true);
        }
        const result = pattern ? valueFormatter.format(scaled, pattern, false, this.locale) : this.numbers.format(scaled);
        return result + suffix;
    }

    private draw({width, height}: powerbi.IViewport, value: number | null, format?: string): void {
        const { autoMinimum, minimum, autoMaximum, maximum } = this.settings.gauge;
        const label = this.settings.status.label;
        const percentage = format && (/^p[0-9]*$/i.test(format) || valueFormatter.getFormatMetadata(format).hasPercent);
        minimum.visible = !autoMinimum.value;
        maximum.visible = !autoMaximum.value;
        const defaultMax = percentage ? 1 : 10;
        minimum.value ??= 0;
        maximum.value ??= defaultMax;
        const min = autoMinimum.value ? 0 : minimum.value;
        const max = autoMaximum.value ? defaultMax : maximum.value;
        const valid = Number.isFinite(min) && Number.isFinite(max) && max > min;
        const title = !valid ? "Min must be below max" : value === null ? "No data" : String(label.value ?? "");
        const display = (n: number) => format
            ? valueFormatter.format(n, format, false, this.locale)
            : this.numbers.format(n);
        const text = value === null ? "—" : this.formatCallout(value, format, !!percentage);
        const range = valid ? `, range ${display(min)} to ${display(max)}` : "";
        this.canvas.setAttribute("aria-label", `${title}, ${text}${range}`);
        if (width <= 0 || height <= 0) return;

        const ratio = window.devicePixelRatio || 1;
        this.canvas.width = Math.round(width * ratio);
        this.canvas.height = Math.round(height * ratio);
        const ctx = this.canvas.getContext("2d");
        // Include the round caps in the bounds and anchor their lower edge to the canvas.
        const radius = 248;
        const thickness = 64;
        const curved = this.settings.gauge.curved.value;
        const extension = curved ? Math.PI / 8 : 0;
        const drop = radius * Math.sin(extension);
        const scale = Math.min(width / (2 * radius + thickness), height / (radius + thickness + drop));
        ctx.scale(ratio, ratio);
        const { fill, track, target } = this.settings.colors;
        const contrast = this.palette.isHighContrast;
        const color = this.palette.foreground.value;
        ctx.translate(width / 2, height);
        ctx.scale(scale, scale);


        const middle = -Math.PI / 2;
        const sweep = Math.PI / 2 + extension;
        const cy = -thickness / 2 - drop;
        ctx.lineCap = "round";
        ctx.lineWidth = thickness;
        ctx.strokeStyle = contrast ? color : track.value.value;
        ctx.beginPath();
        ctx.arc(0, cy, radius, middle - sweep, middle + sweep);
        ctx.stroke();

        if (valid && value !== null) {
            const fraction = Math.min(1, Math.max(0, (value - min) / (max - min)));
            const angle = middle + (2 * fraction - 1) * sweep;
            if (fraction > 0) {
                ctx.strokeStyle = contrast ? this.palette.background.value : fill.value.value;
                ctx.lineWidth = contrast ? thickness - 10 : thickness;
                ctx.beginPath();
                ctx.arc(0, cy, radius, middle - sweep, angle);
                ctx.stroke();
            }
            const x = radius * Math.cos(angle);
            const y = cy + radius * Math.sin(angle);
            ctx.save();
            ctx.fillStyle = contrast ? color : target.value.value;
            ctx.globalAlpha = contrast ? 1 : 0.25;
            ctx.beginPath();
            ctx.arc(x, y, 28, 0, 2 * Math.PI);
            ctx.fill();
            ctx.globalAlpha = 1;
            if (contrast) ctx.fillStyle = this.palette.background.value;
            ctx.beginPath();
            ctx.arc(x, y, 18, 0, 2 * Math.PI);
            ctx.fill();
            ctx.restore();
        }

        ctx.textAlign = "center";
        const measureLine = (line: string, card: TextCard, maxWidth: number, maxHeight: number) => {
            const font = card.font;
            const size = Math.max(1, font.fontSize.value) * 96 / 72;
            ctx.font = `${font.italic.value ? "italic" : "normal"} ${font.bold.value ? 700 : 400} ${size}px ${font.fontFamily.value}, system-ui, sans-serif`;
            const metrics = ctx.measureText(line);
            const ascent = metrics.actualBoundingBoxAscent;
            const gap = size * 0.05;
            const descent = metrics.actualBoundingBoxDescent + (font.underline.value ? 2 * gap : 0);
            const fit = Math.min(1, maxWidth / Math.max(1, metrics.width), maxHeight / Math.max(1, ascent + descent));
            return { line, card, typeface: ctx.font, metrics, ascent, descent, gap, fit, height: (ascent + descent) * fit };
        };
        const drawLine = (row: ReturnType<typeof measureLine>, center: number) => {
            const { line, card, typeface, metrics, ascent, descent, gap, fit } = row;
            ctx.font = typeface;
            ctx.save();
            ctx.translate(0, center);
            ctx.scale(fit, fit);
            ctx.fillStyle = contrast ? color : card.color.value.value;
            ctx.fillText(line, 0, (ascent - descent) / 2);
            if (card.font.underline.value) {
                ctx.fillRect(-metrics.width / 2, (ascent + descent) / 2 - gap, metrics.width, gap);
            }
            ctx.restore();
        };
        const callout = measureLine(text, this.settings.callout, 300, 68);
        const status = title.trim() ? measureLine(title, this.settings.status, curved ? 356 : 384, 48) : null;
        const spacing = status ? Math.max(8, Math.min(16, status.height * 0.45)) : 0;
        const blockHeight = callout.height + spacing + (status?.height ?? 0);
        const textCenter = curved ? cy + 26 : -72;
        const top = Math.min(textCenter - blockHeight / 2, -14 - blockHeight);
        drawLine(callout, top + callout.height / 2);
        if (status) drawLine(status, top + callout.height + spacing + status.height / 2);
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.formatter.buildFormattingModel(this.settings);
    }
}
