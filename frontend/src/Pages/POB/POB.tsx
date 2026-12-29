import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Select, { type SelectInstance } from "react-select";
import axios from "axios";
import isEqual from "lodash/isEqual";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import DailyPriceNotice from "../../Components/DailyPriceNotice/DailyPriceNotice";
import "./POB.css";
import BillRow, { type ItemOption } from "./BillRow/BillRow";
import {
    generateEmptyBill,
    generateEmptyBillRow,
    useBillStore,
} from "../../stores/billStore";
import { useItemStore } from "../../stores/itemStore";
import { useSupplierStore } from "../../stores/supplierStore";
import { addDraftBill, deleteDraftBill } from "../../stores/draftBills";
import { createSingleBill } from "../../services/billService";
import { createCreditBill } from "../../services/creditBillService";
import { useCreditPurchasesStore } from "../../stores/creditPurchasesStore";
import { usePurchaseHistoryStore } from "../../stores/purchaseHistoryStore";
import type {
    BillRowToCreate,
    BillToCreate,
    PurchaseType,
    RubberLatexParametricData,
} from "../../types/billTypes";
import type { Item } from "../../types/types";
import WannaUpdateDraftBillModal from "../../Modals/WannUpdateDraftBillModal/WannaUpdateDraftBillModal";
import SaveBillModal, {
    type SaveBillModalStatus,
} from "../../Modals/SaveBillModal/SaveBillModal";
import RubberLatexModal from "../../Modals/RubberLatexModal/RubberLatexModal";
import CreditSwitchModal from "../../Modals/CreditSwitchModal/CreditSwitchModal";
import { isRubberLatexItem } from "../../utility/rubberLatex";
import { generateInvoiceId } from "../../utility/randomgen";
import {
    floorToTwoDecimals,
    formatPhoneNumber,
    formatPrice,
    roundToTwoDecimals,
} from "../../utility/formatting";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

interface SupplierOption {
    value: string;
    label: string;
    name: string;
    rawPhone: string;
    formattedPhone: string;
}

interface PurchaseTypeOption {
    value: PurchaseType;
    label: string;
}

const PURCHASE_TYPE_OPTIONS: PurchaseTypeOption[] = [
    { value: "Cash", label: "Cash" },
    { value: "Credit", label: "Credit" },
];

const supplierSelectStyles = createUnifiedSelectStyles<SupplierOption>({
    width: "240px",
    menuWidth: "280px",
    height: "36px",
    minHeight: "36px",
});

const purchaseTypeSelectStyles = createUnifiedSelectStyles<PurchaseTypeOption>({
    width: "120px",
    menuWidth: "130px",
    height: "36px",
    minHeight: "36px",
});

const columns: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Remove", width: "100px", flex: 0, alignment: "ac" },
];

function normalizeRowsForComparison(rows: BillRowToCreate[]) {
    return rows
        .filter((r) => Boolean(r.item_id))
        .map((r) => ({
            item_id: r.item_id,
            itemName: r.itemName,
            itemType: r.itemType || "Flat-Rate",
            qty: floorToTwoDecimals(r.qty),
            billedUPrice: roundToTwoDecimals(r.billedUPrice),
            parametricData: r.parametricData ?? null,
        }));
}

function POB() {
    const bill = useBillStore((state) => state.bill);
    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);

    const { billRows } = bill;
    const purchaseType: PurchaseType = bill.purchaseType || "Cash";

    const supplierSelectRef =
        useRef<SelectInstance<SupplierOption, false>>(null);
    const itemSelectRefs = useRef<
        Map<number, SelectInstance<ItemOption, false>>
    >(new Map());
    const priceInputRefs = useRef<Map<number, HTMLInputElement>>(new Map());

    const [latexModalState, setLatexModalState] = useState<{
        rowNo: number;
        item: Item;
        initialData?: RubberLatexParametricData;
    } | null>(null);

    const [creditSwitchState, setCreditSwitchState] = useState<{
        nonCreditRows: BillRowToCreate[];
        newDraftBillId: string;
    } | null>(null);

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

    const registerItemSelectRef = useCallback(
        (
            rowNo: number,
            instance: SelectInstance<ItemOption, false> | null,
        ) => {
            if (instance) {
                itemSelectRefs.current.set(rowNo, instance);
            } else {
                itemSelectRefs.current.delete(rowNo);
            }
        },
        [],
    );

    const registerPriceInputRef = useCallback(
        (rowNo: number, input: HTMLInputElement | null) => {
            if (input) {
                priceInputRefs.current.set(rowNo, input);
            } else {
                priceInputRefs.current.delete(rowNo);
            }
        },
        [],
    );

    const handleOpenLatexModal = useCallback(
        (
            rowNo: number,
            item: Item,
            existing?: RubberLatexParametricData,
        ) => {
            setLatexModalState({ rowNo, item, initialData: existing });
        },
        [],
    );

    const handleConfirmLatexModal = useCallback(
        (data: RubberLatexParametricData) => {
            if (!latexModalState) return;
            const targetRowNo = latexModalState.rowNo;

            useBillStore.setState((state) => ({
                bill: {
                    ...state.bill,
                    billRows: state.bill.billRows.map((row, idx) =>
                        idx === targetRowNo - 1
                            ? {
                                  ...row,
                                  itemType: "Parametric" as const,
                                  qty: data.totalDryMass,
                                  parametricData: data,
                              }
                            : row,
                    ),
                },
            }));

            setLatexModalState(null);

            // Preserve POB keyboard flow: advance focus to Billed U.Price once complete
            if (data.tareWeight !== null && data.metrolacReading !== null) {
                setTimeout(() => {
                    const priceEl = priceInputRefs.current.get(targetRowNo);
                    priceEl?.focus();
                    priceEl?.select();
                }, 30);
            }
        },
        [latexModalState],
    );

    const handleAdvanceToNextRow = useCallback((currentRowNo: number) => {
        const nextRowNo = currentRowNo + 1;
        const currentRows = useBillStore.getState().bill.billRows;

        if (nextRowNo > currentRows.length) {
            useBillStore.getState().addBillRow();
        }

        setTimeout(() => {
            const nextSelect = itemSelectRefs.current.get(nextRowNo);
            if (nextSelect) {
                nextSelect.focus();
            }
        }, 20);
    }, []);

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

    const isUnchangedFromDraft = useMemo(() => {
        if (!isDraft) return false;
        const drafts: BillToCreate[] = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        );
        const savedDraft = drafts.find((d) => d.billId === bill.billId);
        if (!savedDraft) return false;

        return (
            (savedDraft.purchaseType || "Cash") === purchaseType &&
            savedDraft.supplier_id === bill.supplier_id &&
            savedDraft.supplierName === bill.supplierName &&
            isEqual(
                normalizeRowsForComparison(savedDraft.billRows),
                normalizeRowsForComparison(billRows),
            )
        );
    }, [
        isDraft,
        purchaseType,
        bill.billId,
        bill.supplier_id,
        bill.supplierName,
        billRows,
        draftSyncTick,
    ]);

    const isDraftButtonDisabled =
        !hasAnySelectedItem || (isDraft && isUnchangedFromDraft);

    const draftButtonTooltip = !hasAnySelectedItem
        ? "At least one item is needed to save as a draft"
        : isDraft && isUnchangedFromDraft
          ? "No changes made to update the draft"
          : undefined;

    function handleSaveAsDraft() {
        if (isDraftButtonDisabled) return;

        const currentBill = useBillStore.getState().bill;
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
            (localBill!.purchaseType || "Cash") ===
                (currentBill.purchaseType || "Cash") &&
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

    function handlePurchaseTypeChange(nextType: PurchaseType) {
        if (nextType === purchaseType) return;

        if (nextType === "Credit") {
            const currentBill = useBillStore.getState().bill;
            const nonCreditRows = currentBill.billRows.filter((row) => {
                if (!row.item_id) return false;
                const matched = items.find((it) => it._id === row.item_id);
                return !matched?.isCreditPurchasable;
            });

            if (nonCreditRows.length > 0) {
                setCreditSwitchState({
                    nonCreditRows,
                    newDraftBillId: generateInvoiceId(),
                });
                return;
            }
        }

        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                purchaseType: nextType,
            },
        }));
    }

    function handleMoveNonCreditToDraft() {
        if (!creditSwitchState) return;
        const currentBill = useBillStore.getState().bill;
        const { nonCreditRows, newDraftBillId } = creditSwitchState;

        addDraftBill({
            billId: newDraftBillId,
            supplier_id: currentBill.supplier_id,
            supplierName: currentBill.supplierName,
            purchaseType: "Cash",
            createdOn: new Date().toISOString(),
            billRows: nonCreditRows,
        });

        const remainingCreditRows = currentBill.billRows.filter((row) => {
            if (!row.item_id) return false;
            const matched = items.find((it) => it._id === row.item_id);
            return Boolean(matched?.isCreditPurchasable);
        });

        useBillStore.setState({
            bill: {
                ...currentBill,
                purchaseType: "Credit",
                billRows:
                    remainingCreditRows.length > 0
                        ? [...remainingCreditRows, generateEmptyBillRow()]
                        : [generateEmptyBillRow()],
            },
        });

        setCreditSwitchState(null);
        showSuccessToast(
            `Moved ${nonCreditRows.length} non-credit ${nonCreditRows.length === 1 ? "item" : "items"} to draft "${newDraftBillId}".`,
        );
    }

    function handleRemoveNonCreditItems() {
        if (!creditSwitchState) return;
        const currentBill = useBillStore.getState().bill;
        const remainingCreditRows = currentBill.billRows.filter((row) => {
            if (!row.item_id) return false;
            const matched = items.find((it) => it._id === row.item_id);
            return Boolean(matched?.isCreditPurchasable);
        });

        useBillStore.setState({
            bill: {
                ...currentBill,
                purchaseType: "Credit",
                billRows:
                    remainingCreditRows.length > 0
                        ? [...remainingCreditRows, generateEmptyBillRow()]
                        : [generateEmptyBillRow()],
            },
        });

        setCreditSwitchState(null);
    }

    async function handleSave() {
        if (saveModalState.open) return;

        // Blur active input first so any typed qty/price commits cleanly before validation
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

        const currentBill = useBillStore.getState().bill;
        const activePurchaseType: PurchaseType =
            currentBill.purchaseType || "Cash";

        // Q16: Credit purchase must have a valid Supplier selected (not Unknown)
        if (
            activePurchaseType === "Credit" &&
            (!currentBill.supplier_id ||
                currentBill.supplier_id === UNKNOWN_SUPPLIER_ID)
        ) {
            showErrorToast(
                "A valid Supplier must be selected for a Credit Purchase.",
            );
            return;
        }

        setSaveValidationTriggered(true);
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

        if (activePurchaseType === "Credit") {
            const hasNonCredit = normalizedRows.some((row) => {
                const matchedItem = items.find((it) => it._id === row.item_id);
                return !matchedItem?.isCreditPurchasable;
            });
            if (hasNonCredit) {
                validationErrors.push(
                    "One or more items in this bill cannot be purchased on credit.",
                );
            }
        }

        const missingTareParams = normalizedRows.some((row) => {
            const matchedItem = items.find((it) => it._id === row.item_id);
            if (!isRubberLatexItem(matchedItem)) return false;
            return (
                !row.parametricData ||
                row.parametricData.parametricKey !== "RUBBER_LATEX" ||
                row.parametricData.tareWeight === null ||
                row.parametricData.tareWeight === undefined
            );
        });

        if (missingTareParams) {
            validationErrors.push(
                "Tare Weight must be entered for Rubber Latex.",
            );
        }

        const missingLatexParams =
            !missingTareParams &&
            normalizedRows.some((row) => {
                const matchedItem = items.find((it) => it._id === row.item_id);
                if (!isRubberLatexItem(matchedItem)) return false;
                return (
                    !row.parametricData ||
                    row.parametricData.parametricKey !== "RUBBER_LATEX" ||
                    row.parametricData.metrolacReading === null ||
                    !(row.parametricData.totalDryMass > 0)
                );
            });

        if (missingLatexParams) {
            validationErrors.push(
                "Please enter Gross Weight, Tare Weight, and Metrolac Reading for Rubber Latex.",
            );
        }

        if (
            !missingTareParams &&
            !missingLatexParams &&
            normalizedRows.some((row) => row.qty <= 0)
        ) {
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

        setSaveModalState({
            open: true,
            status: "loading",
            errors: [],
        });

        try {
            const billToSubmit: BillToCreate = {
                ...currentBill,
                purchaseType: activePurchaseType,
                billRows: normalizedRows,
            };

            const result =
                activePurchaseType === "Credit"
                    ? await createCreditBill(billToSubmit)
                    : await createSingleBill(billToSubmit);

            if (result) {
                setSaveModalState({
                    open: true,
                    status: "success",
                    errors: [],
                });

                // Mark history/credit list stale so navigating shows the new bill immediately
                if (activePurchaseType === "Credit") {
                    useCreditPurchasesStore.setState({ hasInitialized: false });
                } else {
                    usePurchaseHistoryStore.setState({ hasInitialized: false });
                }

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
                            purchaseType: activePurchaseType,
                            isPaid: activePurchaseType === "Cash",
                            issuedAt:
                                result.data?.issuedAt ||
                                result.data?.createdAt ||
                                new Date().toISOString(),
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

    // Keep latest handlers in refs for global keyboard listener
    const actionsRef = useRef({
        handleSave,
        handleSaveAsDraft,
        createNewBill,
        isDraftButtonDisabled,
        modalsOpen:
            saveModalState.open ||
            showUpdateModal ||
            Boolean(latexModalState) ||
            Boolean(creditSwitchState),
    });
    actionsRef.current = {
        handleSave,
        handleSaveAsDraft,
        createNewBill,
        isDraftButtonDisabled,
        modalsOpen:
            saveModalState.open ||
            showUpdateModal ||
            Boolean(latexModalState) ||
            Boolean(creditSwitchState),
    };

    // POB Global Keyboard Shortcuts: Shift+Enter (Pay & Print), Alt+S (Supplier), Alt+D (Draft), Alt+N (New Bill)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (actionsRef.current.modalsOpen) return;

            if (e.shiftKey && e.key === "Enter") {
                e.preventDefault();
                actionsRef.current.handleSave();
                return;
            }

            if (e.altKey && !e.ctrlKey && !e.metaKey) {
                const lower = e.key.toLowerCase();
                if (lower === "s") {
                    e.preventDefault();
                    supplierSelectRef.current?.focus();
                } else if (lower === "d") {
                    e.preventDefault();
                    if (!actionsRef.current.isDraftButtonDisabled) {
                        actionsRef.current.handleSaveAsDraft();
                    }
                } else if (lower === "n") {
                    e.preventDefault();
                    actionsRef.current.createNewBill();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown, true);
        return () => window.removeEventListener("keydown", handleKeyDown, true);
    }, []);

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
                    purchaseType={purchaseType}
                    onClose={() =>
                        setSaveModalState((prev) => ({ ...prev, open: false }))
                    }
                    onSuccessComplete={handleSaveSuccessComplete}
                />
            )}

            {creditSwitchState && (
                <CreditSwitchModal
                    nonCreditItems={creditSwitchState.nonCreditRows}
                    newDraftBillId={creditSwitchState.newDraftBillId}
                    onMoveToDraft={handleMoveNonCreditToDraft}
                    onRemoveItems={handleRemoveNonCreditItems}
                    onCancel={() => setCreditSwitchState(null)}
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

            {latexModalState && (
                <RubberLatexModal
                    item={latexModalState.item}
                    unitPrice={
                        billRows[latexModalState.rowNo - 1]?.billedUPrice ??
                        latexModalState.item.unitPrice
                    }
                    initialData={latexModalState.initialData}
                    onCancel={() => setLatexModalState(null)}
                    onConfirm={handleConfirmLatexModal}
                />
            )}

            {/* Daily Price Update Reminder Notice */}
            <DailyPriceNotice />

            <ButtonList>
                <div className="pob-header-info">
                    <div className="pob-header-item">
                        <span className="pob-header-label">Invoice ID:</span>
                        <span className="mono bill-id-text">{bill.billId}</span>
                    </div>

                    <div className="pob-header-item">
                        <span className="pob-header-label">Supplier:</span>
                        <Select<SupplierOption, false>
                            ref={supplierSelectRef}
                            styles={supplierSelectStyles}
                            options={supplierOptions}
                            value={selectedSupplierOption}
                            isClearable
                            openMenuOnFocus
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

                    <div className="pob-header-item">
                        <span className="pob-header-label">Purchase Type:</span>
                        <Select<PurchaseTypeOption, false>
                            styles={purchaseTypeSelectStyles}
                            options={PURCHASE_TYPE_OPTIONS}
                            value={
                                PURCHASE_TYPE_OPTIONS.find(
                                    (opt) => opt.value === purchaseType,
                                ) ?? PURCHASE_TYPE_OPTIONS[0]
                            }
                            isSearchable={false}
                            isClearable={false}
                            onChange={(opt) => {
                                if (opt) handlePurchaseTypeChange(opt.value);
                            }}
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
                    {purchaseType === "Credit"
                        ? "Issue & Print"
                        : "Pay & Print"}
                </button>
            </ButtonList>

            <div className="container-table pob-table-container">
                <TableHeader columns={columns} />

                <div className="pob-table-body">
                    {billRows.map((billRow, index) => (
                        <BillRow
                            key={billRow.key || `${billRow.item_id}-${index}`}
                            rowNo={index + 1}
                            item_id={billRow.item_id}
                            qty={billRow.qty}
                            billedUPrice={billRow.billedUPrice}
                            parametricData={billRow.parametricData}
                            purchaseType={purchaseType}
                            items={items}
                            saveValidationTriggered={saveValidationTriggered}
                            registerItemSelectRef={registerItemSelectRef}
                            registerPriceInputRef={registerPriceInputRef}
                            onOpenLatexModal={handleOpenLatexModal}
                            onAdvanceToNextRow={handleAdvanceToNextRow}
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

                <div className="pob-shortcuts-bar">
                    <span className="pob-shortcut-item">
                        <kbd className="pob-kbd">Enter</kbd> Next field
                    </span>
                    <span className="pob-shortcut-item">
                        <kbd className="pob-kbd">Shift+Enter</kbd>{" "}
                        {purchaseType === "Credit"
                            ? "Issue & Print"
                            : "Pay & Print"}
                    </span>
                    <span className="pob-shortcut-item">
                        <kbd className="pob-kbd">Alt+S</kbd> Supplier
                    </span>
                    <span className="pob-shortcut-item">
                        <kbd className="pob-kbd">Alt+D</kbd> Draft
                    </span>
                    <span className="pob-shortcut-item">
                        <kbd className="pob-kbd">Alt+N</kbd> New Bill
                    </span>
                </div>
            </div>
        </>
    );
}

export default POB;
