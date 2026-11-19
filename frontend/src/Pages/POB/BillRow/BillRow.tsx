import React, { useEffect, useMemo, useRef, useState } from "react";
import Select from "react-select";
import "./BillRow.css";
import type { Item } from "../../../types/types";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import {
    floorToTwoDecimals,
    formatFlooredQty,
    formatPrice,
    formatRowNumber,
    roundToTwoDecimals,
} from "../../../utility/formatting";
import { createUnifiedSelectStyles } from "../../../utility/selectStyles";
import { matchesItemPhoneticQuery } from "../../../utility/sinhalaPhonetics";
import {
    generateEmptyBillRow,
    useBillStore,
} from "../../../stores/billStore";

interface BillRowProps {
    rowNo: number;
    item_id: string;
    qty: number;
    billedUPrice: number;
    items: Item[];
}

interface ItemOption {
    value: string;
    label: string;
    name: string;
    unitPrice: number;
}

const itemSelectStyles = createUnifiedSelectStyles<ItemOption>({
    width: "100%",
    menuWidth: "380px",
    height: "34px",
    minHeight: "34px",
});

const BillRow = React.memo(function BillRow(props: BillRowProps) {
    const { rowNo, item_id, qty, billedUPrice, items } = props;

    // Local string state for decimal inputs so 2 decimal places ("1.00", "500.00") display on mount & blur
    const [qtyText, setQtyText] = useState<string>(() =>
        formatFlooredQty(qty),
    );
    const [priceText, setPriceText] = useState<string>(() =>
        formatPrice(roundToTwoDecimals(billedUPrice)),
    );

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
            }));
    }, [items]);

    const selectedItemOption = useMemo<ItemOption | null>(() => {
        if (!item_id) return null;
        return itemOptions.find((opt) => opt.value === item_id) ?? null;
    }, [item_id, itemOptions]);

    function handleSelectItem(option: ItemOption | null) {
        if (!option) return;

        const roundedPrice = roundToTwoDecimals(option.unitPrice);
        setPriceText(formatPrice(roundedPrice));

        useBillStore.setState((state) => {
            const updatedRows = state.bill.billRows.map((billRow, index) =>
                index === rowNo - 1
                    ? {
                          ...billRow,
                          item_id: option.value,
                          itemName: option.name,
                          billedUPrice: roundedPrice,
                          qty: floorToTwoDecimals(billRow.qty),
                      }
                    : billRow,
            );

            // Auto-append a new empty Bill Row if the bottom row is no longer empty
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

    function handleQtyBlur() {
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
        const raw = e.target.value;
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

    function handlePriceBlur() {
        priceFocusedRef.current = false;
        const rounded = roundToTwoDecimals(Number(priceText));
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

    const total =
        floorToTwoDecimals(qty) * roundToTwoDecimals(billedUPrice);

    return (
        <div className="container-tr">
            <div
                className="row al mono"
                style={{ flexGrow: 0, width: "65px" }}
            >
                {formatRowNumber(rowNo)}
            </div>

            <div className="row al" style={{ flexGrow: 1 }}>
                <div className="bill-row-select-wrap">
                    <Select<ItemOption, false>
                        styles={itemSelectStyles}
                        options={itemOptions}
                        value={selectedItemOption}
                        isClearable={false}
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
                    />
                </div>
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="bill-row-input"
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
                    onBlur={handleQtyBlur}
                />
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="bill-row-input"
                    type="text"
                    inputMode="decimal"
                    value={priceText}
                    disabled={!item_id}
                    onFocus={(e) => {
                        priceFocusedRef.current = true;
                        e.currentTarget.select();
                    }}
                    onClick={(e) => e.currentTarget.select()}
                    onMouseUp={(e) => e.preventDefault()}
                    onChange={handlePriceChange}
                    onBlur={handlePriceBlur}
                />
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {formatPrice(total)}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "100px" }}>
                <DeleteButton onClickFunction={deleteRow} />
            </div>
        </div>
    );
});

export default BillRow;
