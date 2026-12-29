import type { DrcLookupEntry, Item } from "../types/types";
import type { RubberLatexParametricData } from "../types/billTypes";
import { floorToTwoDecimals, roundToTwoDecimals } from "./formatting";

export const RUBBER_LATEX_KEY = "RUBBER_LATEX" as const;

export const RUBBER_LATEX_DRC_TABLE: DrcLookupEntry[] = [
    { metrolacReading: 150, drcFactor: 0.34 },
    { metrolacReading: 140, drcFactor: 0.32 },
    { metrolacReading: 130, drcFactor: 0.3 },
    { metrolacReading: 120, drcFactor: 0.28 },
    { metrolacReading: 110, drcFactor: 0.26 },
    { metrolacReading: 100, drcFactor: 0.24 },
    { metrolacReading: 90, drcFactor: 0.22 },
    { metrolacReading: 80, drcFactor: 0.2 },
    { metrolacReading: 70, drcFactor: 0.18 },
];

export function isRubberLatexItem(item?: Item | null): boolean {
    if (!item) return false;
    if (item.parametricKey === RUBBER_LATEX_KEY) return true;
    return item.type === "Parametric" && /rubber latex/i.test(item.name || "");
}

export function isRubberLatexRow(row?: {
    parametricData?: RubberLatexParametricData;
}): boolean {
    return row?.parametricData?.parametricKey === RUBBER_LATEX_KEY;
}

export function getDrcTableForItem(item?: Item | null): DrcLookupEntry[] {
    const customTable = item?.parametricConfig?.drcTable;
    if (Array.isArray(customTable) && customTable.length > 0) {
        return customTable;
    }
    return RUBBER_LATEX_DRC_TABLE;
}

export function getDrcFactor(
    metrolacReading: number,
    item?: Item | null,
): number | null {
    const entry = getDrcTableForItem(item).find(
        (row) => Number(row.metrolacReading) === Number(metrolacReading),
    );
    return entry ? Number(entry.drcFactor) : null;
}

export interface RubberLatexCalculationResult {
    valid: boolean;
    error: string | null;
    grossWeight: number;
    tareWeight: number | null;
    latexMass: number;
    metrolacReading: number | null;
    drcFactor: number | null;
    totalDryMass: number;
}

export function calculateRubberLatexMetrics(
    grossWeightInput: number,
    tareWeightInput: number | null,
    metrolacReading: number | null,
    item?: Item | null,
): RubberLatexCalculationResult {
    const grossWeight =
        Number.isFinite(grossWeightInput) && grossWeightInput > 0
            ? floorToTwoDecimals(grossWeightInput)
            : 0;

    const hasTare =
        tareWeightInput !== null &&
        Number.isFinite(tareWeightInput) &&
        tareWeightInput >= 0;
    const tareWeight = hasTare ? floorToTwoDecimals(tareWeightInput!) : null;

    const latexMass =
        grossWeight > 0 && tareWeight !== null && grossWeight > tareWeight
            ? roundToTwoDecimals(grossWeight - tareWeight)
            : 0;

    const drcFactor =
        metrolacReading !== null
            ? getDrcFactor(metrolacReading, item)
            : null;

    const totalDryMass =
        latexMass > 0 && drcFactor !== null
            ? floorToTwoDecimals(latexMass * drcFactor)
            : 0;

    let error: string | null = null;
    if (!Number.isFinite(grossWeightInput) || grossWeight <= 0) {
        error = "Gross Weight must be greater than 0.00 kg.";
    } else if (tareWeight === null) {
        error = "Tare Weight must be entered for Rubber Latex.";
    } else if (grossWeight <= tareWeight) {
        error = "Gross Weight must be greater than Tare Weight.";
    } else if (metrolacReading === null || drcFactor === null) {
        error = "Please select a Metrolac Reading.";
    } else if (totalDryMass <= 0) {
        error = "Total Dry Mass must be greater than 0.00 kg.";
    }

    return {
        valid: error === null,
        error,
        grossWeight,
        tareWeight,
        latexMass,
        metrolacReading,
        drcFactor,
        totalDryMass,
    };
}
