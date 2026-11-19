import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import axios from "axios";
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
import SaveBillModal, {
    type SaveBillModalStatus,
} from "../../Modals/SaveBillModal/SaveBillModal";
import {
    floorToTwoDecimals,
    formatPhoneNumber,
    formatPrice,
    roundToTwoDecimals,
} from "../../utility/formatting";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import { showSuccessToast } from "../../stores/toastStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";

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

function normalizeRowsForComparison(rows: BillRowToCreate[]) {
    return rows
        .filter((r) => Boolean(r.item_id))
        .map((r) => ({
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
    const [saveValidationTriggered, setSaveValidationTriggered] =
        useState(false);
    const [saveModalState, setSaveModalState] = useState<{
        open: boolean;
        status: SaveBillModalStatus;
        errors: string[];
    }>({
        open: false,
        status: "loading",
        errors: [],
    });

    // Track a version counter whenever a draft is saved/updated so comparison re-evaluates
    const [draftSyncTick, setDraftSyncTick] = useState(0);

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
        setSaveValidationTriggered(false);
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

    const hasAnySelectedItem = selectedRows.length > 0;

    // Check whether the current bill has any changes compared to the saved draft in localStorage
    const isUnchangedFromDraft = useMemo(() => {
        if (!isDraft) return false;
        const drafts: BillToCreate[] = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        );
        const savedDraft = drafts.find((d) => d.billId === bill.billId);
        if (!savedDraft) return false;

        return (
            savedDraft.supplier_id === bill.supplier_id &&
            savedDraft.supplierName === bill.supplierName &&
            isEqual(
                normalizeRowsForComparison(savedDraft.billRows),
                normalizeRowsForComparison(billRows),
            )
        );
    }, [isDraft, bill.billId, bill.supplier_id, bill.supplierName, billRows, draftSyncTick]);

    const isDraftButtonDisabled =
        !hasAnySelectedItem || (isDraft && isUnchangedFromDraft);

    const draftButtonTooltip = !hasAnySelectedItem
        ? "At least one item is needed to save as a draft"
        : isDraft && isUnchangedFromDraft
          ? "No changes made to update the draft"
          : undefined;

    function handleSaveAsDraft() {
        const currentBill = useBillStore.getState().bill;
        // Remove only rows where item is not selected (0.00 qty or billedUPrice can stay in drafts)
        const rowsWithSelectedItem = currentBill.billRows
            .filter((row) => Boolean(row.item_id))
            .map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            }));

        if (rowsWithSelectedItem.length === 0) {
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
            billRows: rowsWithSelectedItem,
        };

        useBillStore.setState({ bill: cleanedBill });
        addDraftBill(cleanedBill);
        setIsDraft(true);
        setDraftSyncTick((t) => t + 1);
        showSuccessToast(
            isDraft ? "Draft bill updated." : "Invoice saved as draft.",
        );
    }

    function createNewBill() {
        const currentBill = useBillStore.getState().bill;
        const rowsWithSelectedItem = currentBill.billRows
            .filter((row) => Boolean(row.item_id))
            .map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            }));

        if (rowsWithSelectedItem.length === 0) {
            setIsDraft(false);
            setSaveValidationTriggered(false);
            useBillStore.setState({ bill: generateEmptyBill() });
            return;
        }

        useBillStore.setState({
            bill: {
                ...currentBill,
                billRows: rowsWithSelectedItem,
            },
        });

        const localBill: BillToCreate | undefined = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        ).find(
            (saved: BillToCreate) => saved.billId === currentBill.billId,
        );

        const unchanged =
            Boolean(localBill) &&
            localBill!.supplier_id === currentBill.supplier_id &&
            localBill!.supplierName === currentBill.supplierName &&
            isEqual(
                normalizeRowsForComparison(localBill!.billRows),
                normalizeRowsForComparison(rowsWithSelectedItem),
            );

        if (unchanged) {
            setIsDraft(false);
            setSaveValidationTriggered(false);
            useBillStore.setState({ bill: generateEmptyBill() });
            return;
        }

        setShowUpdateModal(true);
    }

    async function handleSave() {
        setSaveValidationTriggered(true);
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
            setSaveModalState({
                open: true,
                status: "validation-error",
                errors: ["Need at least one item in the invoice to proceed."],
            });
            return;
        }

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

        const validationErrors: string[] = [];

        if (normalizedRows.some((row) => row.qty <= 0)) {
            validationErrors.push("Qty can not be 0.00.");
        }

        if (normalizedRows.some((row) => row.billedUPrice <= 0)) {
            validationErrors.push("Billed Unit Price can not be 0.00.");
        }

        const hasOutOfLimitPrice = normalizedRows.some((row) => {
            if (row.billedUPrice <= 0) return false;
            const matchedItem = items.find((it) => it._id === row.item_id);
            if (!matchedItem) return false;
            const hasMin =
                typeof matchedItem.minUnitPrice === "number" &&
                Number.isFinite(matchedItem.minUnitPrice);
            const hasMax =
                typeof matchedItem.maxUnitPrice === "number" &&
                Number.isFinite(matchedItem.maxUnitPrice);
            return (
                (hasMin && row.billedUPrice < matchedItem.minUnitPrice!) ||
                (hasMax && row.billedUPrice > matchedItem.maxUnitPrice!)
            );
        });

        if (hasOutOfLimitPrice) {
            validationErrors.push(
                "Billed Unit Prices can not be outside the allowed item price limits.",
            );
        }

        if (validationErrors.length > 0) {
            setSaveModalState({
                open: true,
                status: "validation-error",
                errors: validationErrors,
            });
            return;
        }

        // Send API request with blocking loading modal
        setSaveModalState({
            open: true,
            status: "loading",
            errors: [],
        });

        try {
            const billToSubmit: BillToCreate = {
                ...currentBill,
                billRows: normalizedRows,
            };

            const result = await createSingleBill(billToSubmit);
            if (result) {
                setSaveModalState({
                    open: true,
                    status: "success",
                    errors: [],
                });

                const matchedSupplier = suppliers.find(
                    (s) => s._id === billToSubmit.supplier_id,
                );

                usePrintConfigStore
                    .getState()
                    .printInvoice(
                        {
                            billId:
                                result.data?.billId || billToSubmit.billId,
                            supplierName:
                                result.data?.supplierName ||
                                billToSubmit.supplierName,
                            supplierContactNo:
                                matchedSupplier?.contactNo || "",
                            createdAt:
                                result.data?.createdAt ||
                                new Date().toISOString(),
                            billRows:
                                result.data?.billRows ||
                                billToSubmit.billRows,
                        },
                        { isCopy: false },
                    )
                    .catch((printErr) => {
                        console.error("Print error:", printErr);
                    });
            }
        } catch (err: unknown) {
            let message = "Failed to save invoice.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            setSaveModalState({
                open: true,
                status: "api-error",
                errors: [message],
            });
        }
    }

    const handleSaveSuccessComplete = () => {
        const currentBillId = useBillStore.getState().bill.billId;
        deleteDraftBill(currentBillId);
        setIsDraft(false);
        setSaveValidationTriggered(false);
        setSaveModalState({ open: false, status: "loading", errors: [] });
        useBillStore.setState({ bill: generateEmptyBill() });
    };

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
            {saveModalState.open && (
                <SaveBillModal
                    status={saveModalState.status}
                    errors={saveModalState.errors}
                    onClose={() =>
                        setSaveModalState((prev) => ({ ...prev, open: false }))
                    }
                    onSuccessComplete={handleSaveSuccessComplete}
                />
            )}

            {showUpdateModal && (
                <WannaUpdateDraftBillModal
                    isDraft={isDraft}
                    onCancel={() => {
                        setShowUpdateModal(false);
                    }}
                    onNo={() => {
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        setSaveValidationTriggered(false);
                        useBillStore.setState({ bill: generateEmptyBill() });
                    }}
                    onYes={() => {
                        const currentBill = useBillStore.getState().bill;
                        const rowsWithSelectedItem =
                            currentBill.billRows.filter((r) =>
                                Boolean(r.item_id),
                            );
                        if (rowsWithSelectedItem.length > 0) {
                            addDraftBill({
                                ...currentBill,
                                billRows: rowsWithSelectedItem,
                            });
                        }
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        setSaveValidationTriggered(false);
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

                <span
                    className="pob-tooltip-wrapper"
                    data-tooltip={draftButtonTooltip}
                    title={draftButtonTooltip}
                >
                    <button
                        type="button"
                        className="btn bo"
                        disabled={isDraftButtonDisabled}
                        onClick={handleSaveAsDraft}
                    >
                        {isDraft ? "Update Draft" : "Save as Draft"}
                    </button>
                </span>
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
                        saveValidationTriggered={saveValidationTriggered}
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
