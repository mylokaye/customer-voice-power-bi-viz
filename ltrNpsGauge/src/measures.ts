import powerbi from "powerbi-visuals-api";
import { valueFormatter } from "powerbi-visuals-utils-formattingutils";

export interface Measure {
    column: powerbi.DataViewMetadataColumn;
    value: powerbi.PrimitiveValue;
}

export function readMeasures(view?: powerbi.DataView) {
    const table = view?.table;
    const columns = table?.columns ?? view?.metadata?.columns ?? [];
    const measures = columns.map((column, index) => ({
        column,
        value: table ? table.rows?.[0]?.[index] : view.single?.value
    }));
    const score = measures.find(m => m.column.roles?.score)
        ?? (!table && !measures[0]?.column.roles ? measures[0] : undefined);
    return {
        score,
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
