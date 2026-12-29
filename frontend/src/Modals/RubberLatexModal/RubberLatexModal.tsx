import { useEffect, useMemo, useRef, useState } from "react";
import Select, { type SelectInstance } from "react-select";
import { Droplets, X } from "lucide-react";
import type { Item } from "../../types/types";
import type { RubberLatexParametricData } from "../../types/billTypes";
import {
    calculateRubberLatexMetrics,
    getDrcTableForItem,
    RUBBER_LATEX_KEY,
} from "../../utility/rubberLatex";
import {
    floorToTwoDecimals,
    formatFlooredQty,
    formatPrice,
    roundToTwoDecimals,
} from "../../utility/formatting";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import "./RubberLatexModal.css";

interface MetrolacOption {
    value: number;
    label: string;
    drcFactor: number;
}

const metrolacSelectStyles = createUnifiedSelectStyles<MetrolacOption>({
    width: "100%",
    menuWidth: "100%",
    height: "36px",
    minHeight: "36px",
});

interface RubberLatexModalProps {
    item: Item;
    unitPrice?: number;
    initialData?: RubberLatexParametricData;
    onCancel: () => void;
    onConfirm: (data: RubberLatexParametricData) => void;
}

function RubberLatexModal({
    item,
    unitPrice = item.unitPrice,
    initialData,
    onCancel,
    onConfirm,
}: RubberLatexModalProps) {
    const [grossText, setGrossText] = useState<string>(() =>
        initialData ? formatFlooredQty(initialData.grossWeight) : "0.00",
    );
    // Tare Weight starts intentionally empty (null) so user must type it consciously
    const [tareText, setTareText] = useState<string>(() =>
        initialData && initialData.tareWeight !== null
            ? formatFlooredQty(initialData.tareWeight)
            : "",
    );
    const [metrolacReading, setMetrolacReading] = useState<number | null>(
        initialData ? initialData.metrolacReading : null,
    );
    const [submittedError, setSubmittedError] = useState<string | null>(null);

    const grossInputRef = useRef<HTMLInputElement>(null);
    const tareInputRef = useRef<HTMLInputElement>(null);
    const metrolacSelectRef =
        useRef<SelectInstance<MetrolacOption, false>>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (
                initialData &&
                initialData.grossWeight > 0 &&
                initialData.tareWeight === null
            ) {
                tareInputRef.current?.focus();
            } else if (
                initialData &&
                initialData.grossWeight > 0 &&
                initialData.metrolacReading === null
            ) {
                metrolacSelectRef.current?.focus();
            } else {
                grossInputRef.current?.focus();
                grossInputRef.current?.select();
            }
        }, 20);
        return () => clearTimeout(timer);
    }, [initialData]);

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onCancel();
            }
        };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, [onCancel]);

    const metrolacOptions = useMemo<MetrolacOption[]>(() => {
        return getDrcTableForItem(item).map((entry) => ({
            value: entry.metrolacReading,
            label: `${entry.metrolacReading} (DRC ${entry.drcFactor.toFixed(2)})`,
            drcFactor: entry.drcFactor,
        }));
    }, [item]);

    const selectedMetrolacOption = useMemo<MetrolacOption | null>(() => {
        if (metrolacReading === null) return null;
        return (
            metrolacOptions.find((opt) => opt.value === metrolacReading) ?? null
        );
    }, [metrolacOptions, metrolacReading]);

    const parsedGross = grossText.trim() === "" ? NaN : Number(grossText);
    const parsedTare: number | null =
        tareText.trim() === "" ? null : Number(tareText);

    const calc = useMemo(
        () =>
            calculateRubberLatexMetrics(
                parsedGross,
                parsedTare,
                metrolacReading,
                item,
            ),
        [parsedGross, parsedTare, metrolacReading, item],
    );

    const safeUnitPrice = roundToTwoDecimals(unitPrice);
    const estimatedTotal = calc.totalDryMass * safeUnitPrice;

    function handleWeightChange(raw: string, setter: (val: string) => void) {
        if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
        setter(raw);
        if (submittedError) setSubmittedError(null);
    }

    function handleGrossBlur() {
        if (grossText.trim() === "") {
            setGrossText("0.00");
            return;
        }
        setGrossText(formatFlooredQty(floorToTwoDecimals(Number(grossText))));
    }

    function handleTareBlur() {
        // Keep empty as null — do NOT convert untouched blank input to "0.00"
        if (tareText.trim() === "") {
            return;
        }
        const num = Number(tareText);
        if (!Number.isFinite(num) || num < 0) {
            setTareText("");
            return;
        }
        setTareText(formatFlooredQty(floorToTwoDecimals(num)));
    }

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!Number.isFinite(parsedGross) || calc.grossWeight <= 0) {
            setSubmittedError("Gross Weight must be greater than 0.00 kg.");
            return;
        }
        if (calc.tareWeight !== null && calc.grossWeight <= calc.tareWeight) {
            setSubmittedError(
                "Gross Weight must be greater than Tare Weight.",
            );
            return;
        }

        setSubmittedError(null);

        onConfirm({
            parametricKey: RUBBER_LATEX_KEY,
            grossWeight: calc.grossWeight,
            tareWeight: calc.tareWeight,
            latexMass: calc.tareWeight !== null ? calc.latexMass : 0,
            metrolacReading:
                calc.tareWeight !== null ? calc.metrolacReading : metrolacReading,
            drcFactor: calc.drcFactor,
            totalDryMass:
                calc.tareWeight !== null && calc.metrolacReading !== null
                    ? calc.totalDryMass
                    : 0,
        });
    }

    return (
        <div className="modal overlay" onClick={onCancel}>
            <div
                className="container-modal edit latex-modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="latex-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header latex-modal-header">
                    <h3
                        id="latex-modal-title"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                        }}
                    >
                        <Droplets size={20} color="#fd6100" />
                        <span style={{ fontWeight: "500" }}>{item.name}</span>
                    </h3>
                    <p style={{ fontSize: "13px", color: "#574c45", textAlign: "center" }}>
                        Enter weights and Metrolac reading to calculate Total
                        Dry Mass
                    </p>
                    <button
                        type="button"
                        className="page-search-clear latex-modal-close-btn"
                        aria-label="Close"
                        onClick={onCancel}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="div-form modal">
                    <form onSubmit={handleSubmit} noValidate>
                        <div className="latex-form-rows">
                            {/* Row 1: Gross Weight, Tare Weight, Latex Mass */}
                            <div className="latex-row-3">
                                <div className="div-input">
                                    <label htmlFor="latex-gross-weight">
                                        Gross Weight (kg):
                                    </label>
                                    <input
                                        ref={grossInputRef}
                                        id="latex-gross-weight"
                                        className="mono"
                                        type="text"
                                        inputMode="decimal"
                                        value={grossText}
                                        onFocus={(e) =>
                                            e.currentTarget.select()
                                        }
                                        onClick={(e) =>
                                            e.currentTarget.select()
                                        }
                                        onMouseUp={(e) => e.preventDefault()}
                                        onChange={(e) =>
                                            handleWeightChange(
                                                e.target.value,
                                                setGrossText,
                                            )
                                        }
                                        onBlur={handleGrossBlur}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleGrossBlur();
                                                tareInputRef.current?.focus();
                                                tareInputRef.current?.select();
                                            }
                                        }}
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="latex-tare-weight">
                                        Tare Weight (kg):
                                    </label>
                                    <input
                                        ref={tareInputRef}
                                        id="latex-tare-weight"
                                        className="mono"
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="Enter tare"
                                        value={tareText}
                                        onFocus={(e) =>
                                            e.currentTarget.select()
                                        }
                                        onClick={(e) =>
                                            e.currentTarget.select()
                                        }
                                        onMouseUp={(e) => e.preventDefault()}
                                        onChange={(e) =>
                                            handleWeightChange(
                                                e.target.value,
                                                setTareText,
                                            )
                                        }
                                        onBlur={handleTareBlur}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleTareBlur();
                                                metrolacSelectRef.current?.focus();
                                            }
                                        }}
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="latex-net-mass">
                                        Latex Mass (kg):
                                    </label>
                                    <input
                                        id="latex-net-mass"
                                        type="text"
                                        className="mono latex-calc-input"
                                        value={
                                            calc.tareWeight !== null
                                                ? formatFlooredQty(
                                                    calc.latexMass,
                                                )
                                                : "—"
                                        }
                                        disabled
                                    />
                                </div>
                            </div>

                            {/* Row 2: Metrolac Reading, Total Dry Mass */}
                            <div className="latex-row-2">
                                <div className="div-input">
                                    <label htmlFor="latex-metrolac">
                                        Metrolac Reading:
                                    </label>
                                    <Select<MetrolacOption, false>
                                        ref={metrolacSelectRef}
                                        inputId="latex-metrolac"
                                        styles={metrolacSelectStyles}
                                        options={metrolacOptions}
                                        value={selectedMetrolacOption}
                                        isClearable={false}
                                        openMenuOnFocus
                                        maxMenuHeight={114}
                                        placeholder="-- Select Metrolac --"
                                        noOptionsMessage={() =>
                                            "No matching reading"
                                        }
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        onChange={(option) => {
                                            setMetrolacReading(
                                                option ? option.value : null,
                                            );
                                            if (submittedError)
                                                setSubmittedError(null);
                                        }}
                                        filterOption={(candidate, rawInput) => {
                                            const query = rawInput
                                                .trim()
                                                .toLowerCase();
                                            if (!query) return true;
                                            return (
                                                String(
                                                    candidate.data.value,
                                                ).includes(query) ||
                                                candidate.data.label
                                                    .toLowerCase()
                                                    .includes(query)
                                            );
                                        }}
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="latex-dry-mass">
                                        Total Dry Mass (kg):
                                    </label>
                                    <input
                                        id="latex-dry-mass"
                                        type="text"
                                        className="mono latex-dry-mass-input"
                                        value={
                                            calc.tareWeight !== null &&
                                                calc.metrolacReading !== null
                                                ? formatFlooredQty(
                                                    calc.totalDryMass,
                                                )
                                                : "—"
                                        }
                                        disabled
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="latex-price-preview">
                            <span>
                                Est. Total ({formatFlooredQty(calc.totalDryMass)}{" "}
                                kg &times; {formatPrice(safeUnitPrice)})
                            </span>
                            <strong className="mono">
                                LKR {formatPrice(estimatedTotal)}
                            </strong>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {submittedError && (
                                <p role="alert">&#8226; {submittedError}</p>
                            )}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                onClick={onCancel}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn orng">
                                Apply Parameters
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default RubberLatexModal;
