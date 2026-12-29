import React, { useEffect, useMemo, useRef, useState } from "react";
import Select, { type SelectInstance } from "react-select";
import { Droplets, X } from "lucide-react";
import "./BillRow.css";
import type { Item } from "../../../types/types";
import type {
    PurchaseType,
    RubberLatexParametricData,
} from "../../../types/billTypes";
import {
    floorToTwoDecimals,
    formatFlooredQty,
    formatPrice,
    formatRowNumber,
    parsePriceInput,
    roundToTwoDecimals,
    stripPriceCommas,
} from "../../../utility/formatting";
import { createUnifiedSelectStyles } from "../../../utility/selectStyles";
import { matchesItemPhoneticQuery } from "../../../utility/sinhalaPhonetics";
import { isRubberLatexItem } from "../../../utility/rubberLatex";
import { showErrorToast } from "../../../stores/toastStore";
import {
    generateEmptyBillRow,
    useBillStore,
} from "../../../stores/billStore";

export interface ItemOption {
    value: string;
    label: string;
    name: string;
    unitPrice: number;
    isCreditPurchasable: boolean;
}

interface BillRowProps {
    rowNo: number;
    item_id: string;
    qty: number;
    billedUPrice: number;
    parametricData?: RubberLatexParametricData;
    purchaseType?: PurchaseType;
    items: Item[];
    saveValidationTriggered?: boolean;
    registerItemSelectRef?: (
        rowNo: number,
        instance: SelectInstance<ItemOption, false> | null,
    ) => void;
    registerPriceInputRef?: (
        rowNo: number,
        input: HTMLInputElement | null,
    ) => void;
    onOpenLatexModal?: (
        rowNo: number,
        item: Item,
        existing?: RubberLatexParametricData,
    ) => void;
    onAdvanceToNextRow?: (currentRowNo: number) => void;
}

const itemSelectStyles = createUnifiedSelectStyles<ItemOption>({
    width: "100%",
    menuWidth: "380px",
    height: "34px",
    minHeight: "34px",
});

const BillRow = React.memo(function BillRow(props: BillRowProps) {
    const {
        rowNo,
        item_id,
        qty,
        billedUPrice,
        parametricData,
        purchaseType = "Cash",
        items,
        registerItemSelectRef,
        registerPriceInputRef,
        onOpenLatexModal,
        onAdvanceToNextRow,
    } = props;

    const [qtyText, setQtyText] = useState<string>(() =>
        formatFlooredQty(qty),
    );
    const [priceText, setPriceText] = useState<string>(() =>
        formatPrice(roundToTwoDecimals(billedUPrice)),
    );

    const qtyInputRef = useRef<HTMLInputElement>(null);
    const priceInputRef = useRef<HTMLInputElement>(null);
    const qtyFocusedRef = useRef(false);
    const priceFocusedRef = useRef(false);

    useEffect(() => {
        if (!qtyFocusedRef.current) {
            setQtyText(formatFlooredQty(qty));
        }
    }, [qty]);

    useEffect(() => {
        if (!priceFocusedRef.current) {
            setPriceText(formatPrice(roundToTwoDecimals(billedUPrice)));
        }
    }, [billedUPrice]);

    const itemOptions = useMemo<ItemOption[]>(() => {
        return items
            .filter((item) => Boolean(item._id))
            .map((item) => ({
                value: item._id!,
                label: item.name,
                name: item.name,
                unitPrice: item.unitPrice,
                isCreditPurchasable: Boolean(item.isCreditPurchasable),
            }));
    }, [items]);

    const selectedItem = useMemo<Item | undefined>(() => {
        if (!item_id) return undefined;
        return items.find((it) => it._id === item_id);
    }, [item_id, items]);

    const selectedItemOption = useMemo<ItemOption | null>(() => {
        if (!item_id) return null;
        return itemOptions.find((opt) => opt.value === item_id) ?? null;
    }, [item_id, itemOptions]);

    // Check price range limits and 0.00 values
    const isLatex = isRubberLatexItem(selectedItem);
    const hasSavedLatexWeights =
        isLatex &&
        parametricData?.parametricKey === "RUBBER_LATEX" &&
        parametricData.grossWeight > 0;
    const isTarePending =
        hasSavedLatexWeights &&
        (parametricData!.tareWeight === null ||
            parametricData!.tareWeight === undefined);
    const hasCompleteLatexData =
        hasSavedLatexWeights &&
        !isTarePending &&
        parametricData!.metrolacReading !== null &&
        parametricData!.drcFactor !== null &&
        parametricData!.totalDryMass > 0;
    const effectiveQty = isLatex
        ? hasCompleteLatexData
            ? floorToTwoDecimals(parametricData!.totalDryMass)
            : 0
        : floorToTwoDecimals(qty);

    const roundedPrice = roundToTwoDecimals(billedUPrice);
    const flooredQty = effectiveQty;

    const hasMinLimit =
        selectedItem !== undefined &&
        typeof selectedItem.minUnitPrice === "number" &&
        Number.isFinite(selectedItem.minUnitPrice);
    const hasMaxLimit =
        selectedItem !== undefined &&
        typeof selectedItem.maxUnitPrice === "number" &&
        Number.isFinite(selectedItem.maxUnitPrice);

    const isOutOfPriceRange =
        Boolean(item_id) &&
        ((hasMinLimit && roundedPrice < selectedItem!.minUnitPrice!) ||
            (hasMaxLimit && roundedPrice > selectedItem!.maxUnitPrice!));

    // Having 0.00 value for qty or billedUPrice always applies danger styles
    const isQtyInvalid = isLatex ? !hasCompleteLatexData : flooredQty <= 0;
    const isPriceInvalid = roundedPrice <= 0 || isOutOfPriceRange;

    const priceTooltip = useMemo(() => {
        if (!item_id) return undefined;
        if (hasMinLimit && hasMaxLimit) {
            return `Allowed range: ${formatPrice(selectedItem!.minUnitPrice!)} - ${formatPrice(selectedItem!.maxUnitPrice!)}`;
        }
        return undefined;
    }, [item_id, hasMinLimit, hasMaxLimit, selectedItem]);

    function handleSelectItem(option: ItemOption | null) {
        if (!option) return;

        const matchedItem = items.find((it) => it._id === option.value);

        // Enforce credit-purchasable item restriction in Credit mode
        if (purchaseType === "Credit" && !matchedItem?.isCreditPurchasable) {
            showErrorToast("This item cannot be purchased on credit");
            return;
        }

        const selectingLatex = isRubberLatexItem(matchedItem);
        const nextPrice = roundToTwoDecimals(option.unitPrice);
        setPriceText(formatPrice(nextPrice));

        useBillStore.setState((state) => {
            const updatedRows = state.bill.billRows.map((billRow, index) => {
                if (index !== rowNo - 1) return billRow;

                if (selectingLatex) {
                    return {
                        ...billRow,
                        item_id: option.value,
                        itemName: option.name,
                        itemType: "Parametric" as const,
                        billedUPrice: nextPrice,
                        qty: 0,
                        parametricData: undefined,
                    };
                }

                return {
                    ...billRow,
                    item_id: option.value,
                    itemName: option.name,
                    itemType: "Flat-Rate" as const,
                    billedUPrice: nextPrice,
                    qty: billRow.qty > 0 ? floorToTwoDecimals(billRow.qty) : 1,
                    parametricData: undefined,
                };
            });

            const lastRow = updatedRows[updatedRows.length - 1];
            const shouldAppendEmpty = Boolean(lastRow && lastRow.item_id);

            return {
                bill: {
                    ...state.bill,
                    billRows: shouldAppendEmpty
                        ? [...updatedRows, generateEmptyBillRow()]
                        : updatedRows,
                },
            };
        });

        if (selectingLatex && matchedItem) {
            // Immediately open the Rubber Latex parameter form
            setTimeout(() => {
                onOpenLatexModal?.(rowNo, matchedItem, undefined);
            }, 0);
            return;
        }

        // Keyboard layout: After selecting a flat-rate item, focus immediately moves to Qty of this row
        setTimeout(() => {
            qtyInputRef.current?.focus();
            qtyInputRef.current?.select();
        }, 20);
    }

    function handleQtyChange(e: React.ChangeEvent<HTMLInputElement>) {
        const raw = e.target.value;
        if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
        setQtyText(raw);

        const numeric = raw === "" ? 0 : floorToTwoDecimals(Number(raw));
        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? { ...billRow, qty: numeric }
                        : billRow,
                ),
            },
        }));
    }

    function commitQty() {
        qtyFocusedRef.current = false;
        const floored = floorToTwoDecimals(Number(qtyText));
        setQtyText(formatFlooredQty(floored));

        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? { ...billRow, qty: floored }
                        : billRow,
                ),
            },
        }));
    }

    function handlePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
        const raw = stripPriceCommas(e.target.value);
        if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
        setPriceText(raw);

        const numeric = raw === "" ? 0 : roundToTwoDecimals(Number(raw));
        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? { ...billRow, billedUPrice: numeric }
                        : billRow,
                ),
            },
        }));
    }

    function commitPrice() {
        priceFocusedRef.current = false;
        const parsed = parsePriceInput(priceText);
        const rounded = roundToTwoDecimals(Number.isFinite(parsed) ? parsed : 0);
        setPriceText(formatPrice(rounded));

        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? { ...billRow, billedUPrice: rounded }
                        : billRow,
                ),
            },
        }));
    }

    function deleteRow() {
        useBillStore.setState((state) => {
            const remaining = state.bill.billRows.filter(
                (_, index) => index !== rowNo - 1,
            );
            return {
                bill: {
                    ...state.bill,
                    billRows:
                        remaining.length > 0
                            ? remaining
                            : [generateEmptyBillRow()],
                },
            };
        });
    }

    const total = flooredQty * roundedPrice;

    return (
        <div className="container-tr">
            <div
                className="row al mono"
                style={{ flexGrow: 0, width: "65px" }}
            >
                {formatRowNumber(rowNo)}
            </div>

            <div className="row al" style={{ flexGrow: 1 }}>
                <div className="bill-row-item-cell">
                    <div className="bill-row-select-wrap" style={{ paddingRight: 0 }}>
                        <Select<ItemOption, false>
                            ref={(instance) =>
                                registerItemSelectRef?.(rowNo, instance)
                            }
                            styles={itemSelectStyles}
                            options={itemOptions}
                            value={selectedItemOption}
                            isClearable={false}
                            openMenuOnFocus
                            placeholder="-- Select Item --"
                            noOptionsMessage={() => "No matching item"}
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            onChange={handleSelectItem}
                            filterOption={(candidate, rawInput) =>
                                matchesItemPhoneticQuery(
                                    candidate.data.name,
                                    rawInput,
                                )
                            }
                            formatOptionLabel={(option, meta) => {
                                const showCashOnly =
                                    meta.context === "menu" &&
                                    purchaseType === "Credit" &&
                                    !option.isCreditPurchasable;
                                return (
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: "8px",
                                        }}
                                    >
                                        <span style={{ fontWeight: 500 }}>
                                            {option.name}
                                        </span>
                                        {showCashOnly && (
                                            <span
                                                style={{
                                                    fontSize: "11px",
                                                    fontWeight: 600,
                                                    color: "#8b7d75",
                                                    backgroundColor: "#f3ece4",
                                                    padding: "1px 6px",
                                                    borderRadius: "4px",
                                                    flexShrink: 0,
                                                }}
                                            >
                                                (Cash Only)
                                            </span>
                                        )}
                                    </div>
                                );
                            }}
                        />
                    </div>

                    {isLatex && selectedItem && (
                        hasSavedLatexWeights && parametricData ? (
                            <div className="bill-row-latex-summary">
                                <Droplets size={13} color="#fd6100" />
                                <span className="mono">
                                    Gross: {formatFlooredQty(parametricData.grossWeight)} kg
                                    {" • "}
                                    {parametricData.tareWeight !== null
                                        ? `Tare: ${formatFlooredQty(parametricData.tareWeight)} kg • Latex: ${formatFlooredQty(parametricData.latexMass)} kg`
                                        : "Tare: Pending • Latex: —"}
                                    {" • "}
                                    {parametricData.metrolacReading !== null &&
                                    parametricData.drcFactor !== null
                                        ? `Metrolac: ${parametricData.metrolacReading} (DRC ${parametricData.drcFactor.toFixed(2)})`
                                        : "Metrolac: Pending"}
                                </span>
                                <button
                                    type="button"
                                    className="bill-row-latex-edit-btn"
                                    onClick={() =>
                                        onOpenLatexModal?.(
                                            rowNo,
                                            selectedItem,
                                            parametricData,
                                        )
                                    }
                                >
                                    Edit
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="bill-row-latex-enter-btn"
                                onClick={() =>
                                    onOpenLatexModal?.(
                                        rowNo,
                                        selectedItem,
                                        parametricData,
                                    )
                                }
                            >
                                <Droplets size={13} />
                                <span>Enter Latex Parameters</span>
                            </button>
                        )
                    )}
                </div>
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                {item_id ? (
                    isLatex && selectedItem ? (
                        <span
                            className={`bill-row-tooltip-wrap ${
                                isQtyInvalid
                                    ? "bill-row-tooltip-wrap--invalid"
                                    : "bill-row-tooltip-wrap--valid"
                            }`}
                            data-tooltip-text={
                                isTarePending
                                    ? "Tare Weight required — click to enter"
                                    : hasSavedLatexWeights &&
                                        !hasCompleteLatexData
                                      ? "Metrolac Reading pending — click to enter"
                                      : isQtyInvalid
                                        ? "Click to enter Rubber Latex parameters"
                                        : "Dry Mass (kg) — click to edit parameters"
                            }
                        >
                            <input
                                ref={qtyInputRef}
                                className={`bill-row-input bill-row-input--latex mono${isQtyInvalid ? " bill-row-input--invalid" : ""}`}
                                type="text"
                                readOnly
                                value={formatFlooredQty(flooredQty)}
                                data-row={rowNo}
                                onClick={() =>
                                    onOpenLatexModal?.(
                                        rowNo,
                                        selectedItem,
                                        parametricData,
                                    )
                                }
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        onOpenLatexModal?.(
                                            rowNo,
                                            selectedItem,
                                            parametricData,
                                        );
                                    }
                                }}
                            />
                        </span>
                    ) : (
                        <span
                            className={`bill-row-tooltip-wrap${isQtyInvalid ? " bill-row-tooltip-wrap--invalid" : ""}`}
                            data-tooltip-text={
                                isQtyInvalid
                                    ? "Quantity can not be 0.00"
                                    : undefined
                            }
                        >
                            <input
                                ref={qtyInputRef}
                                className={`bill-row-input${isQtyInvalid ? " bill-row-input--invalid" : ""}`}
                                type="text"
                                inputMode="decimal"
                                value={qtyText}
                                data-row={rowNo}
                                onFocus={(e) => {
                                    qtyFocusedRef.current = true;
                                    e.currentTarget.select();
                                }}
                                onClick={(e) => e.currentTarget.select()}
                                onMouseUp={(e) => e.preventDefault()}
                                onChange={handleQtyChange}
                                onBlur={commitQty}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        commitQty();
                                        priceInputRef.current?.focus();
                                        priceInputRef.current?.select();
                                    }
                                }}
                            />
                        </span>
                    )
                ) : null}
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                {item_id ? (
                    <span
                        className={`bill-row-tooltip-wrap ${
                            isPriceInvalid
                                ? "bill-row-tooltip-wrap--invalid"
                                : "bill-row-tooltip-wrap--valid"
                        }`}
                        data-tooltip-text={priceTooltip}
                    >
                        <input
                            ref={(el) => {
                                priceInputRef.current = el;
                                registerPriceInputRef?.(rowNo, el);
                            }}
                            className={`bill-row-input${isPriceInvalid ? " bill-row-input--invalid" : ""}`}
                            type="text"
                            inputMode="decimal"
                            value={priceText}
                            onFocus={(e) => {
                                priceFocusedRef.current = true;
                                e.currentTarget.select();
                            }}
                            onClick={(e) => e.currentTarget.select()}
                            onMouseUp={(e) => e.preventDefault()}
                            onChange={handlePriceChange}
                            onBlur={commitPrice}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    commitPrice();
                                    onAdvanceToNextRow?.(rowNo);
                                }
                            }}
                        />
                    </span>
                ) : null}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {item_id ? formatPrice(total) : null}
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "100px" }}>
                <button
                    type="button"
                    className="bill-row-remove-btn"
                    aria-label="Remove row"
                    title="Remove row"
                    onClick={deleteRow}
                >
                    <X size={15} strokeWidth={2.3} />
                </button>
            </div>
        </div>
    );
});

export default BillRow;
