import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import isEqual from "lodash/isEqual";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";
import BillRow from "./BillRow/BillRow";
import {
    generateEmptyBill,
    generateEmptyBillRow,
    useBillStore,
} from "../../stores/billStore";
import { useItemStore } from "../../stores/itemStore";
import { useSupplierStore } from "../../stores/supplierStore";
import { addDraftBill, deleteDraftBill } from "../../stores/draftBills";
import { createSingleBill } from "../../services/billService";
import type { BillRowToCreate, BillToCreate } from "../../types/billTypes";
import WannaUpdateDraftBillModal from "../../Modals/WannUpdateDraftBillModal/WannaUpdateDraftBillModal";
import {
    floorToTwoDecimals,
    formatPhoneNumber,
    formatPrice,
    roundToTwoDecimals,
} from "../../utility/formatting";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

interface SupplierOption {
    value: string;
    label: string;
    name: string;
    rawPhone: string;
    formattedPhone: string;
}

const supplierSelectStyles = createUnifiedSelectStyles<SupplierOption>({
    width: "280px",
    menuWidth: "300px",
});

const columns: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Delete", width: "100px", flex: 0, alignment: "ar" },
];

function isValidDraftRow(row: BillRowToCreate): boolean {
    return (
        Boolean(row.item_id) &&
        floorToTwoDecimals(row.qty) > 0 &&
        roundToTwoDecimals(row.billedUPrice) > 0
    );
}

function normalizeRowsForComparison(rows: BillRowToCreate[]) {
    return rows.filter(isValidDraftRow).map((r) => ({
        item_id: r.item_id,
        itemName: r.itemName,
        qty: floorToTwoDecimals(r.qty),
        billedUPrice: roundToTwoDecimals(r.billedUPrice),
    }));
}

function POB() {
    const bill = useBillStore((state) => state.bill);
    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);

    const { billRows } = bill;

    const [showUpdateModal, setShowUpdateModal] = useState(false);
    const [isDraft, setIsDraft] = useState<boolean>(() => {
        const drafts: BillToCreate[] = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        );
        return drafts.some((localBill) => localBill.billId === bill.billId);
    });

    useEffect(() => {
        const drafts: BillToCreate[] = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        );
        setIsDraft(
            drafts.some((localBill) => localBill.billId === bill.billId),
        );
    }, [bill.billId]);

    const supplierOptions = useMemo<SupplierOption[]>(() => {
        const list = [...suppliers];
        if (!list.some((s) => s._id === UNKNOWN_SUPPLIER_ID)) {
            list.unshift({
                _id: UNKNOWN_SUPPLIER_ID,
                name: "Unknown",
                contactNo: "",
            });
        }

        return list
            .filter((s) => Boolean(s._id))
            .map((s) => {
                const rawPhone = (s.contactNo || "").replace(/\s+/g, "");
                const formattedPhone = s.contactNo
                    ? formatPhoneNumber(s.contactNo)
                    : "";
                return {
                    value: s._id!,
                    label: `${s.name} ${formattedPhone}`.trim(),
                    name: s.name,
                    rawPhone,
                    formattedPhone,
                };
            });
    }, [suppliers]);

    const selectedSupplierOption = useMemo<SupplierOption | null>(() => {
        return (
            supplierOptions.find((opt) => opt.value === bill.supplier_id) ??
            supplierOptions.find((opt) => opt.value === UNKNOWN_SUPPLIER_ID) ??
            null
        );
    }, [bill.supplier_id, supplierOptions]);

    const selectedRows = useMemo(
        () => billRows.filter((row) => Boolean(row.item_id)),
        [billRows],
    );

    const validDraftRows = useMemo(
        () => billRows.filter(isValidDraftRow),
        [billRows],
    );

    const hasAnySelectedItem = selectedRows.length > 0;

    function handleSaveAsDraft() {
        const currentBill = useBillStore.getState().bill;
        const validRows = currentBill.billRows
            .filter(isValidDraftRow)
            .map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            }));

        if (validRows.length === 0) {
            useBillStore.setState({
                bill: {
                    ...currentBill,
                    billRows: [generateEmptyBillRow()],
                },
            });
            return;
        }

        const cleanedBill: BillToCreate = {
            ...currentBill,
            billRows: validRows,
        };

        useBillStore.setState({ bill: cleanedBill });
        addDraftBill(cleanedBill);
        setIsDraft(true);
        showSuccessToast(
            isDraft ? "Draft bill updated." : "Invoice saved as draft.",
        );
    }

    function createNewBill() {
        const currentBill = useBillStore.getState().bill;
        const validRows = currentBill.billRows
            .filter(isValidDraftRow)
            .map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            }));

        // If no valid items are selected in the bill, do not show modal; reset directly
        if (validRows.length === 0) {
            setIsDraft(false);
            useBillStore.setState({ bill: generateEmptyBill() });
            return;
        }

        // Keep only the valid rows in store first
        useBillStore.setState({
            bill: {
                ...currentBill,
                billRows: validRows,
            },
        });

        const localBill: BillToCreate | undefined = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        ).find(
            (saved: BillToCreate) => saved.billId === currentBill.billId,
        );

        const isUnchangedFromDraft =
            Boolean(localBill) &&
            localBill!.supplier_id === currentBill.supplier_id &&
            localBill!.supplierName === currentBill.supplierName &&
            isEqual(
                normalizeRowsForComparison(localBill!.billRows),
                normalizeRowsForComparison(validRows),
            );

        if (isUnchangedFromDraft) {
            setIsDraft(false);
            useBillStore.setState({ bill: generateEmptyBill() });
            return;
        }

        setShowUpdateModal(true);
    }

    async function handleSave() {
        try {
            const currentBill = useBillStore.getState().bill;
            const rowsWithItems = currentBill.billRows.filter((row) =>
                Boolean(row.item_id),
            );

            if (rowsWithItems.length === 0) {
                useBillStore.setState({
                    bill: {
                        ...currentBill,
                        billRows: [generateEmptyBillRow()],
                    },
                });
                showErrorToast(
                    "Need at least one item in the invoice to proceed.",
                );
                return;
            }

            // Remove unselected empty rows first
            const normalizedRows = rowsWithItems.map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            }));

            useBillStore.setState({
                bill: {
                    ...currentBill,
                    billRows: normalizedRows,
                },
            });

            if (normalizedRows.some((row) => row.qty <= 0)) {
                showErrorToast("Quantity can not be 0.00");
                return;
            }

            if (normalizedRows.some((row) => row.billedUPrice <= 0)) {
                showErrorToast("Billed Unit Price can not be 0.00");
                return;
            }

            const billToSubmit: BillToCreate = {
                ...currentBill,
                billRows: normalizedRows,
            };

            const result = await createSingleBill(billToSubmit);
            if (result) {
                deleteDraftBill(billToSubmit.billId);
                setIsDraft(false);
                useBillStore.setState({ bill: generateEmptyBill() });
                showSuccessToast("Invoice saved successfully.");
            }
        } catch (error) {
            console.error(error);
            showErrorToast("Failed to save invoice.");
        }
    }

    const grandTotal = useMemo(() => {
        return billRows.reduce((sum, row) => {
            return (
                sum +
                floorToTwoDecimals(row.qty) *
                    roundToTwoDecimals(row.billedUPrice)
            );
        }, 0);
    }, [billRows]);

    return (
        <>
            {showUpdateModal && (
                <WannaUpdateDraftBillModal
                    onCancel={() => {
                        setShowUpdateModal(false);
                    }}
                    onNo={() => {
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        useBillStore.setState({ bill: generateEmptyBill() });
                    }}
                    onYes={() => {
                        const currentBill = useBillStore.getState().bill;
                        const validRows =
                            currentBill.billRows.filter(isValidDraftRow);
                        if (validRows.length > 0) {
                            addDraftBill({
                                ...currentBill,
                                billRows: validRows,
                            });
                        }
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        useBillStore.setState({ bill: generateEmptyBill() });
                    }}
                />
            )}

            <ButtonList>
                <div className="pob-header-info">
                    <div className="pob-header-item">
                        <span className="pob-header-label">Invoice ID:</span>
                        <span className="mono">{bill.billId}</span>
                    </div>

                    <div className="pob-header-item">
                        <span className="pob-header-label">Supplier:</span>
                        <Select<SupplierOption, false>
                            styles={supplierSelectStyles}
                            options={supplierOptions}
                            value={selectedSupplierOption}
                            isClearable
                            placeholder="Unknown"
                            noOptionsMessage={() => "No matching supplier"}
                            onChange={(option) => {
                                const target = option ?? {
                                    value: UNKNOWN_SUPPLIER_ID,
                                    name: "Unknown",
                                };
                                useBillStore.setState((state) => ({
                                    bill: {
                                        ...state.bill,
                                        supplier_id: target.value,
                                        supplierName: target.name,
                                    },
                                }));
                            }}
                            filterOption={(candidate, rawInput) => {
                                const query = rawInput.trim().toLowerCase();
                                if (!query) return true;
                                const queryNoSpaces = query.replace(/\s+/g, "");
                                const { name, rawPhone, formattedPhone } =
                                    candidate.data;

                                return (
                                    name.toLowerCase().includes(query) ||
                                    (rawPhone !== "" &&
                                        rawPhone
                                            .toLowerCase()
                                            .includes(queryNoSpaces)) ||
                                    (formattedPhone !== "" &&
                                        formattedPhone
                                            .toLowerCase()
                                            .includes(query))
                                );
                            }}
                            formatOptionLabel={(option) => (
                                <div className="ph-supplier-option">
                                    <span className="ph-supplier-name">
                                        {option.name}
                                    </span>
                                    {option.formattedPhone && (
                                        <span className="ph-supplier-phone mono">
                                            {option.formattedPhone}
                                        </span>
                                    )}
                                </div>
                            )}
                        />
                    </div>
                </div>

                <div style={{ flexGrow: 1 }}></div>

                <button
                    type="button"
                    className="btn bo"
                    disabled={!hasAnySelectedItem || validDraftRows.length === 0}
                    onClick={handleSaveAsDraft}
                >
                    {isDraft ? "Update Draft" : "Save as Draft"}
                </button>
                <button
                    type="button"
                    className="btn bo"
                    onClick={createNewBill}
                >
                    Create New Bill
                </button>
                <button
                    type="button"
                    className="btn orng lft"
                    onClick={handleSave}
                >
                    Save & Print
                </button>
            </ButtonList>

            <div className="container-table pob-table-container">
                <TableHeader columns={columns} />
                {billRows.map((billRow, index) => (
                    <BillRow
                        key={billRow.key || `${billRow.item_id}-${index}`}
                        rowNo={index + 1}
                        item_id={billRow.item_id}
                        qty={billRow.qty}
                        billedUPrice={billRow.billedUPrice}
                        items={items}
                    />
                ))}

                <div className="div-add-btn">
                    <button
                        type="button"
                        className="btn orng"
                        onClick={() => {
                            useBillStore.getState().addBillRow();
                        }}
                    >
                        + Add Item
                    </button>
                </div>
                <div className="div-total orng">
                    GRAND TOTAL : {formatPrice(grandTotal)}
                </div>
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {selectedRows.length}{" "}
                    {selectedRows.length === 1 ? "item" : "items"} in invoice
                </div>
            </div>
        </>
    );
}

export default POB;
