import powerbi from "powerbi-visuals-api";
import { valueFormatter } from "powerbi-visuals-utils-formattingutils";

export interface Measure {
    column: powerbi.DataViewMetadataColumn;
    value: powerbi.PrimitiveValue;
}

export function readMeasures(view?: powerbi.DataView) {
    const table = view?.table;
    const columns = table?.columns ?? view?.metadata?.columns ?? [];
    const category = columns.findIndex(column => column.roles?.drillCategory);
    const grouped = category >= 0;
    const rows = table?.rows ?? [];
    const multiple = grouped && (rows.length > 1 || Boolean(view?.metadata.segment));
    // NPS and other non-additive scores must be evaluated by the model.
    const row = multiple ? table?.totals : rows[0];
    const drillTable = grouped && !multiple && row?.[category] != null && table?.identity?.[0]
        ? table : undefined;
    const measures = columns.map((column, index) => ({
        column,
        value: table ? row?.[index] : view.single?.value
    }));
    const score = measures.find(m => m.column.roles?.score)
        ?? (!table && !measures[0]?.column.roles ? measures[0] : undefined);
    const counts = ["detractors", "passives", "promoters"].map(role =>
        measures.find(m => m.column.roles?.[role]));
    return {
        counts,
        multiple,
        score,
        drillTable,
        needsSelection: multiple && row?.[columns.indexOf(score?.column)] === undefined,
        target: measures.find(m => m.column.roles?.target),
        extras: measures.filter(m => m.column.roles?.tooltips)
    };
}

export function measureFormat(column: powerbi.DataViewMetadataColumn): string {
    return valueFormatter.getFormatString(column,
        { objectName: "general", propertyName: "formatString" }, true) || column.format;
}

export function displayMeasure({ column, value }: Measure, locale: string, noData: string): string {
    if (value == null || (typeof value === "number" && !Number.isFinite(value))) return noData;
    return valueFormatter.format(value, measureFormat(column), false, locale);
}

export function validTarget(target: Measure | undefined, min: number, max: number): number | undefined {
    const value = target?.value;
    return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
        ? value : undefined;
}
