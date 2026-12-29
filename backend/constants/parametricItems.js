const Counter = require("../models/counter.model");
const Item = require("../models/item.model");

const RUBBER_LATEX_KEY = "RUBBER_LATEX";
const RUBBER_LATEX_ITEM_NAME = "Rubber Latex | රබර් කිරි";

const RUBBER_LATEX_DRC_TABLE = [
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

const RUBBER_LATEX_FORMULA =
    "totalDryMass = (grossWeight - tareWeight) * drcFactor";

function floor2(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.floor((num + 1e-9) * 100) / 100;
}

function round2(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
}

function computeRubberLatexMetrics(
    input = {},
    drcTable = RUBBER_LATEX_DRC_TABLE,
) {
    const rawGross = Number(input.grossWeight);
    const hasTare =
        input.tareWeight !== null &&
        input.tareWeight !== undefined &&
        String(input.tareWeight).trim() !== "";
    const rawTare = hasTare ? Number(input.tareWeight) : NaN;
    const rawMetrolac = Number(input.metrolacReading);

    if (!Number.isFinite(rawGross) || rawGross <= 0) {
        return { error: "Gross Weight must be greater than 0." };
    }

    if (!hasTare) {
        return { error: "Tare Weight must be entered for Rubber Latex." };
    }

    if (!Number.isFinite(rawTare) || rawTare < 0) {
        return { error: "Tare Weight cannot be negative." };
    }

    const grossWeight = floor2(rawGross);
    const tareWeight = floor2(rawTare);

    if (grossWeight <= tareWeight) {
        return { error: "Gross Weight must be greater than Tare Weight." };
    }

    const table =
        Array.isArray(drcTable) && drcTable.length > 0
            ? drcTable
            : RUBBER_LATEX_DRC_TABLE;

    const entry = table.find(
        (row) => Number(row.metrolacReading) === rawMetrolac,
    );

    if (!entry) {
        return {
            error: "Please select a valid Metrolac Reading from the lookup table.",
        };
    }

    const latexMass = round2(grossWeight - tareWeight);
    if (latexMass <= 0) {
        return { error: "Latex Mass (Net Weight) must be greater than 0." };
    }

    const totalDryMass = floor2(latexMass * Number(entry.drcFactor));
    if (totalDryMass <= 0) {
        return { error: "Total Dry Mass must be greater than 0." };
    }

    return {
        parametricKey: RUBBER_LATEX_KEY,
        grossWeight,
        tareWeight,
        latexMass,
        metrolacReading: Number(entry.metrolacReading),
        drcFactor: Number(entry.drcFactor),
        totalDryMass,
    };
}

async function ensureParametricItemsSeeded() {
    const parametricConfig = {
        drcTable: RUBBER_LATEX_DRC_TABLE,
        unitLabel: "kg (dry)",
    };

    const existing = await Item.findOne({
        $or: [
            { parametricKey: RUBBER_LATEX_KEY },
            { name: RUBBER_LATEX_ITEM_NAME },
        ],
    });

    if (existing) {
        let changed = false;

        if (existing.type !== "Parametric") {
            existing.type = "Parametric";
            changed = true;
        }
        if (existing.parametricKey !== RUBBER_LATEX_KEY) {
            existing.parametricKey = RUBBER_LATEX_KEY;
            changed = true;
        }
        if (existing.formula !== RUBBER_LATEX_FORMULA) {
            existing.formula = RUBBER_LATEX_FORMULA;
            changed = true;
        }
        if (
            JSON.stringify(existing.parametricConfig) !==
            JSON.stringify(parametricConfig)
        ) {
            existing.parametricConfig = parametricConfig;
            changed = true;
        }

        if (changed) {
            await existing.save();
            console.log(
                `Updated parametric config for "${existing.name}".`,
            );
        }
        return existing;
    }

    let counter = await Counter.findOne({ name: "ItemCode" });
    if (!counter) {
        const lastItem = await Item.findOne()
            .sort({ code: -1 })
            .select("code")
            .lean();
        const startValue = (lastItem?.code || 0) + 1;
        counter = await Counter.create({ name: "ItemCode", value: startValue });
    } else {
        counter = await Counter.findOneAndUpdate(
            { name: "ItemCode" },
            { $inc: { value: 1 } },
            { new: true },
        );
    }

    const created = await Item.create({
        code: counter.value,
        name: RUBBER_LATEX_ITEM_NAME,
        type: "Parametric",
        parametricKey: RUBBER_LATEX_KEY,
        formula: RUBBER_LATEX_FORMULA,
        parametricConfig,
        isCreditPurchasable: true,
        unitPrice: 1200,
        minUnitPrice: 500,
        maxUnitPrice: 3000,
    });

    console.log(
        `Seeded parametric item "${RUBBER_LATEX_ITEM_NAME}" (code #${String(created.code).padStart(4, "0")}).`,
    );
    return created;
}

module.exports = {
    RUBBER_LATEX_KEY,
    RUBBER_LATEX_ITEM_NAME,
    RUBBER_LATEX_DRC_TABLE,
    RUBBER_LATEX_FORMULA,
    floor2,
    round2,
    computeRubberLatexMetrics,
    ensureParametricItemsSeeded,
};
