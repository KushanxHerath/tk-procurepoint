import { useEffect, useMemo, useRef, useState } from "react";
import Select from "react-select";
import { Banknote, Eye, Lock, X } from "lucide-react";
import DateRangePicker from "../../Components/DateRangePicker/DateRangePicker";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import CreditSettlementModal from "../../Modals/CreditSettlementModal/CreditSettlementModal";
import { useSupplierStore } from "../../stores/supplierStore";
import { useItemStore } from "../../stores/itemStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { useAuthStore } from "../../stores/authStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";
import { usePurchaseHistoryStore } from "../../stores/purchaseHistoryStore";
import { showSuccessToast } from "../../stores/toastStore";
import {
    getInvoiceFormatById,
    type PrintableInvoiceData,
} from "../../printing/invoiceFormats";
import { printHtmlViaBrowserDialog } from "../../services/qzService";
import {
    areDateRangesEqual,
    areIdArraysEqual,
    useCreditPurchasesStore,
} from "../../stores/creditPurchasesStore";
import type { BillResponse, BillSortOption } from "../../types/billTypes";
import {
    calculateBillTotal,
    formatBillHistoryDate,
    formatBillItemsSummary,
    formatPhoneNumber,
    formatPrice,
    formatRowNumber,
} from "../../utility/formatting";
import { matchesItemPhoneticQuery } from "../../utility/sinhalaPhonetics";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import "../POB/POB.css";
import "../PurchaseHistory/PurchaseHistory.css";
import "./CreditPurchases.css";

interface SupplierOption {
    value: string;
    label: string;
    name: string;
    rawPhone: string;
    formattedPhone: string;
}

interface ItemFilterOption {
    value: string;
    label: string;
    name: string;
}

interface SortOptionItem {
    value: BillSortOption;
    label: string;
}

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

const SORT_OPTIONS: SortOptionItem[] = [
    { value: "date_desc", label: "Issued (Latest - Old)" },
    { value: "date_asc", label: "Issued (Old - Latest)" },
    { value: "supplier_asc", label: "Supplier A-Z" },
    { value: "supplier_desc", label: "Supplier Z-A" },
    { value: "total_desc", label: "Value (Highest - Lowest)" },
    { value: "total_asc", label: "Value (Lowest - Highest)" },
];

const supplierSelectStyles = createUnifiedSelectStyles<SupplierOption>({
    width: "205px",
    menuWidth: "270px",
});

const itemSelectStyles = createUnifiedSelectStyles<ItemFilterOption>({
    width: "205px",
    menuWidth: "280px",
});

const sortSelectStyles = createUnifiedSelectStyles<SortOptionItem>({
    width: "200px",
    menuWidth: "230px",
});

function getBillKey(bill: BillResponse): string {
    return bill._id || bill.billId;
}

function buildPaginationItems(
    currentPage: number,
    totalPages: number,
): (number | "...")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 2) return [1, 2, 3, "...", totalPages];
    if (currentPage === 3) return [1, 2, 3, 4, "...", totalPages];
    if (currentPage >= totalPages - 1) {
        return [1, "...", totalPages - 2, totalPages - 1, totalPages];
    }
    if (currentPage === totalPages - 2) {
        return [
            1,
            "...",
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    }
    return [
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
    ];
}

function CreditPurchases() {
    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);
    const canView = usePermissionStore((state) =>
        state.can("viewCreditPurchases"),
    );
    const callerCanSettle = usePermissionStore((state) =>
        state.can("settleCreditPurchase"),
    );

    const draftSupplierId = useCreditPurchasesStore((s) => s.draftSupplierId);
    const draftDateRange = useCreditPurchasesStore((s) => s.draftDateRange);
    const draftItemIds = useCreditPurchasesStore((s) => s.draftItemIds);
    const appliedSupplierId = useCreditPurchasesStore(
        (s) => s.appliedSupplierId,
    );
    const appliedDateRange = useCreditPurchasesStore((s) => s.appliedDateRange);
    const appliedItemIds = useCreditPurchasesStore((s) => s.appliedItemIds);
    const sort = useCreditPurchasesStore((s) => s.sort);
    const page = useCreditPurchasesStore((s) => s.page);
    const limit = useCreditPurchasesStore((s) => s.limit);
    const bills = useCreditPurchasesStore((s) => s.bills);
    const totalCount = useCreditPurchasesStore((s) => s.totalCount);
    const status = useCreditPurchasesStore((s) => s.status);
    const error = useCreditPurchasesStore((s) => s.error);

    const setDraftSupplierId = useCreditPurchasesStore(
        (s) => s.setDraftSupplierId,
    );
    const setDraftDateRange = useCreditPurchasesStore(
        (s) => s.setDraftDateRange,
    );
    const addDraftItemId = useCreditPurchasesStore((s) => s.addDraftItemId);
    const removeDraftItemId = useCreditPurchasesStore(
        (s) => s.removeDraftItemId,
    );
    const applyFilters = useCreditPurchasesStore((s) => s.applyFilters);
    const setSort = useCreditPurchasesStore((s) => s.setSort);
    const setPage = useCreditPurchasesStore((s) => s.setPage);
    const fetchBills = useCreditPurchasesStore((s) => s.fetchBills);

    const [selectedBillsMap, setSelectedBillsMap] = useState<
        Record<string, BillResponse>
    >({});
    const [showSettlementModal, setShowSettlementModal] = useState(false);

    const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

    const isLoading = status === "loading";
    const controlsDisabled = isLoading || !canView;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const isFilterDirty = useMemo(() => {
        return (
            draftSupplierId !== appliedSupplierId ||
            !areDateRangesEqual(draftDateRange, appliedDateRange) ||
            !areIdArraysEqual(draftItemIds, appliedItemIds)
        );
    }, [
        draftSupplierId,
        appliedSupplierId,
        draftDateRange,
        appliedDateRange,
        draftItemIds,
        appliedItemIds,
    ]);

    useEffect(() => {
        if (canView) {
            fetchBills(false);
        }
    }, [canView, fetchBills]);

    // Sync selected bill objects with latest fetched rows on the active page
    useEffect(() => {
        if (status !== "success") return;
        setSelectedBillsMap((prev) => {
            const keys = Object.keys(prev);
            if (keys.length === 0) return prev;
            const currentByKey = new Map(
                bills.map((b) => [getBillKey(b), b]),
            );
            let changed = false;
            const next: Record<string, BillResponse> = {};
            for (const key of keys) {
                const refreshed = currentByKey.get(key);
                if (refreshed) {
                    next[key] = refreshed;
                    if (refreshed !== prev[key]) changed = true;
                } else {
                    next[key] = prev[key];
                }
            }
            return changed ? next : prev;
        });
    }, [bills, status]);

    const displayedSelectionState = useMemo(() => {
        if (bills.length === 0) {
            return { allSelected: false, someSelected: false };
        }
        let selectedInView = 0;
        for (const bill of bills) {
            if (selectedBillsMap[getBillKey(bill)]) {
                selectedInView += 1;
            }
        }
        return {
            allSelected: selectedInView === bills.length,
            someSelected: selectedInView > 0 && selectedInView < bills.length,
        };
    }, [bills, selectedBillsMap]);

    useEffect(() => {
        if (selectAllCheckboxRef.current) {
            selectAllCheckboxRef.current.indeterminate =
                displayedSelectionState.someSelected;
        }
    }, [displayedSelectionState.someSelected]);

    const selectedBills = useMemo(
        () => Object.values(selectedBillsMap),
        [selectedBillsMap],
    );

    const selectedTotalCreditValue = useMemo(() => {
        return selectedBills.reduce(
            (sum, bill) =>
                sum + calculateBillTotal(bill.billRows, bill.total),
            0,
        );
    }, [selectedBills]);

    const handleToggleSelectAllDisplayed = () => {
        if (controlsDisabled || bills.length === 0) return;

        setSelectedBillsMap((prev) => {
            const next = { ...prev };
            if (displayedSelectionState.allSelected) {
                for (const bill of bills) {
                    delete next[getBillKey(bill)];
                }
            } else {
                for (const bill of bills) {
                    next[getBillKey(bill)] = bill;
                }
            }
            return next;
        });
    };

    const handleToggleRow = (bill: BillResponse) => {
        if (controlsDisabled) return;
        const key = getBillKey(bill);
        setSelectedBillsMap((prev) => {
            const next = { ...prev };
            if (next[key]) {
                delete next[key];
            } else {
                next[key] = bill;
            }
            return next;
        });
    };

    const tableColumns = useMemo<Column[]>(
        () => [
            {
                colName: (
                    <label
                        className="cp-checkbox-wrap"
                        title="Select all displayed credit purchases"
                    >
                        <input
                            ref={selectAllCheckboxRef}
                            type="checkbox"
                            className="cp-select-checkbox"
                            aria-label="Select all displayed credit purchases"
                            disabled={controlsDisabled || bills.length === 0}
                            checked={displayedSelectionState.allSelected}
                            onChange={handleToggleSelectAllDisplayed}
                        />
                    </label>
                ),
                width: "46px",
                flex: 0,
                alignment: "ac",
            },
            { colName: "No.", width: "62px", flex: 0, alignment: "al" },
            { colName: "Bill Id", width: "155px", flex: 0, alignment: "al" },
            { colName: "Issued On", width: "160px", flex: 0, alignment: "al" },
            { colName: "Supplier", width: "185px", flex: 0, alignment: "al" },
            { colName: "Items", width: "220px", flex: 1, alignment: "al" },
            {
                colName: "Total",
                width: "165px",
                flex: 0,
                alignment: "ar",
                paddingRight: "28px",
            },
            { colName: "View", width: "110px", flex: 0, alignment: "ac" },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [
            controlsDisabled,
            bills,
            displayedSelectionState.allSelected,
        ],
    );

    const supplierOptions = useMemo<SupplierOption[]>(() => {
        return suppliers
            .filter((s) => Boolean(s._id) && s._id !== UNKNOWN_SUPPLIER_ID)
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
        if (!draftSupplierId) return null;
        return (
            supplierOptions.find((opt) => opt.value === draftSupplierId) ?? null
        );
    }, [draftSupplierId, supplierOptions]);

    const availableItemOptions = useMemo<ItemFilterOption[]>(() => {
        return items
            .filter((it) => Boolean(it._id) && !draftItemIds.includes(it._id!))
            .map((it) => ({
                value: it._id!,
                label: it.name,
                name: it.name,
            }));
    }, [items, draftItemIds]);

    const selectedChips = useMemo(() => {
        return draftItemIds
            .map((id) => {
                const found = items.find((it) => it._id === id);
                return found ? { id, name: found.name } : null;
            })
            .filter(Boolean) as { id: string; name: string }[];
    }, [draftItemIds, items]);

    const selectedSortOption = useMemo<SortOptionItem>(() => {
        return (
            SORT_OPTIONS.find((opt) => opt.value === sort) ?? SORT_OPTIONS[0]
        );
    }, [sort]);

    const [pageInput, setPageInput] = useState<string>(String(page));
    const originPageRef = useRef<number>(page);

    useEffect(() => {
        setPageInput(String(page));
        originPageRef.current = page;
    }, [page]);

    const commitPageInput = () => {
        const trimmed = pageInput.trim();
        const parsed = Number(trimmed);
        if (
            !trimmed ||
            !Number.isInteger(parsed) ||
            parsed < 1 ||
            parsed > totalPages
        ) {
            setPageInput(String(originPageRef.current));
            return;
        }
        setPageInput(String(parsed));
        if (parsed !== page) setPage(parsed);
    };

    const paginationItems = useMemo(
        () => buildPaginationItems(page, totalPages),
        [page, totalPages],
    );

    const handleViewBill = (bill: BillResponse) => {
        window.open(
            `/view-bill/${encodeURIComponent(bill.billId)}`,
            "_blank",
            "noopener,noreferrer",
        );
    };

    const handleApplyFilters = async () => {
        setSelectedBillsMap({});
        await applyFilters();
    };

    const handleRefresh = async () => {
        if (controlsDisabled) return;
        setSelectedBillsMap({});
        await fetchBills(true);
    };

    const printSettledPaidInvoices = async (settledList: BillResponse[]) => {
        if (!Array.isArray(settledList) || settledList.length === 0) return;

        const printStore = usePrintConfigStore.getState();
        const authUser = useAuthStore.getState().user;
        const cashierName = authUser
            ? [authUser.firstName, authUser.lastName]
                  .filter(Boolean)
                  .join(" ")
                  .trim() || authUser.username
            : undefined;

        const toPrintable = (targetBill: BillResponse): PrintableInvoiceData => {
            const matched = suppliers.find(
                (s) => s._id === targetBill.supplier_id,
            );
            return {
                billId: targetBill.billId,
                supplierName: targetBill.supplierName,
                supplierContactNo:
                    targetBill.supplierContactNo || matched?.contactNo || "",
                purchaseType: "Credit",
                isPaid: true,
                issuedAt: targetBill.issuedAt || targetBill.createdAt,
                createdAt: targetBill.createdAt,
                cashierName,
                billRows: targetBill.billRows,
                total: targetBill.total,
            };
        };

        if (settledList.length === 1) {
            const printRes = await printStore.printInvoice(
                toPrintable(settledList[0]),
                { isCopy: false },
            );
            if (printRes.method === "qz") {
                showSuccessToast("Paid credit receipt sent to printer via QZ Tray.");
            }
            return;
        }

        const qzReady =
            printStore.qzConnected || (await printStore.checkQzConnection());

        if (qzReady) {
            let printedViaQz = 0;
            const remainingForDialog: BillResponse[] = [];
            for (let i = 0; i < settledList.length; i++) {
                const billItem = settledList[i];
                if (remainingForDialog.length > 0) {
                    remainingForDialog.push(billItem);
                    continue;
                }
                const printRes = await printStore.printInvoice(
                    toPrintable(billItem),
                    { isCopy: false },
                );
                if (printRes.method === "qz") {
                    printedViaQz += 1;
                } else {
                    // printInvoice already opened browser dialog for this single item if QZ dropped mid-way
                    break;
                }
            }
            if (printedViaQz > 0) {
                showSuccessToast(
                    `${printedViaQz} paid credit ${printedViaQz === 1 ? "receipt" : "receipts"} sent to printer via QZ Tray.`,
                );
            }
            return;
        }

        // Offline fallback for multiple settled bills: combine all rendered paid invoices into one multi-page print document
        const format = getInvoiceFormatById(printStore.selectedFormatId);
        const renderedDocs = settledList.map((b) =>
            format.renderHtml(toPrintable(b), { isCopy: false }),
        );
        const firstDoc = renderedDocs[0] || "";
        const styleMatch = firstDoc.match(/<style[\s\S]*?<\/style>/i);
        const sharedStyle = styleMatch ? styleMatch[0] : "";
        const pageBodies = renderedDocs.map((docHtml, idx) => {
            const bodyMatch = docHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
            const inner = bodyMatch ? bodyMatch[1] : docHtml;
            const isLast = idx === renderedDocs.length - 1;
            return `<div class="tk-batch-invoice-page"${
                isLast
                    ? ""
                    : ' style="page-break-after: always; break-after: page;"'
            }>${inner}</div>`;
        });
        const firstBillId = String(settledList[0].billId || "invoices").trim();
        const pdfBaseName = `${firstBillId}-original`;
        const combinedHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${pdfBaseName}</title>
${sharedStyle}
</head>
<body>
${pageBodies.join("\n")}
</body>
</html>`;
        printHtmlViaBrowserDialog(combinedHtml, {
            pdfBaseName,
            pdfFileName: `${pdfBaseName}.pdf`,
        });
    };

    return (
        <div className="ph-page">
            {showSettlementModal && selectedBills.length > 0 && (
                <CreditSettlementModal
                    selectedBills={selectedBills}
                    totalAmount={selectedTotalCreditValue}
                    callerCanSettle={callerCanSettle}
                    onClose={() => setShowSettlementModal(false)}
                    onSettled={async (res) => {
                        const fallbackSettled: BillResponse[] =
                            selectedBills.map((b) => ({
                                ...b,
                                purchaseType: "Credit",
                                issuedAt: b.issuedAt || b.createdAt,
                                createdAt: new Date().toISOString(),
                                isPaid: true,
                            }));
                        const billsToPrint =
                            Array.isArray(res.settledBills) &&
                            res.settledBills.length > 0
                                ? res.settledBills
                                : fallbackSettled;

                        setShowSettlementModal(false);
                        setSelectedBillsMap({});
                        usePurchaseHistoryStore.setState({
                            hasInitialized: false,
                        });
                        showSuccessToast(
                            `${res.settledCount} credit ${
                                res.settledCount === 1
                                    ? "purchase"
                                    : "purchases"
                            } (LKR ${formatPrice(
                                res.totalSettledAmount,
                            )}) settled successfully.`,
                        );
                        void printSettledPaidInvoices(billsToPrint);
                        await fetchBills(true);
                        const afterState = useCreditPurchasesStore.getState();
                        if (
                            afterState.bills.length === 0 &&
                            afterState.page > 1
                        ) {
                            const nextPage = Math.max(
                                1,
                                Math.ceil(
                                    afterState.totalCount / afterState.limit,
                                ),
                            );
                            await setPage(nextPage);
                        }
                    }}
                />
            )}

            {/* Top Toolbar */}
            <div className="ph-toolbar">
                <div className="ph-filters-group">
                    <div className="ph-control-item">
                        <span className="ph-label">Supplier:</span>
                        <Select<SupplierOption, false>
                            styles={supplierSelectStyles}
                            options={supplierOptions}
                            value={selectedSupplierOption}
                            isClearable
                            isDisabled={controlsDisabled}
                            placeholder="All Suppliers"
                            noOptionsMessage={() => "No matching supplier"}
                            onChange={(opt) =>
                                setDraftSupplierId(opt?.value ?? "")
                            }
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

                    <div className="ph-control-item">
                        <span className="ph-label">Date:</span>
                        <DateRangePicker
                            value={draftDateRange}
                            onChange={setDraftDateRange}
                            disabled={controlsDisabled}
                        />
                    </div>

                    <div className="ph-control-item">
                        <span className="ph-label">Item(s):</span>
                        <Select<ItemFilterOption, false>
                            styles={itemSelectStyles}
                            options={availableItemOptions}
                            value={null}
                            isClearable={false}
                            isDisabled={controlsDisabled}
                            placeholder={
                                draftItemIds.length > 0
                                    ? "Add another item..."
                                    : "Filter by item(s)..."
                            }
                            noOptionsMessage={() => "No matching items"}
                            onChange={(opt) => {
                                if (opt) addDraftItemId(opt.value);
                            }}
                            filterOption={(candidate, rawInput) =>
                                matchesItemPhoneticQuery(
                                    candidate.data.name,
                                    rawInput,
                                )
                            }
                        />
                    </div>

                    <button
                        type="button"
                        className="btn orng ph-apply-btn"
                        disabled={!isFilterDirty || controlsDisabled}
                        onClick={handleApplyFilters}
                    >
                        {isLoading && isFilterDirty
                            ? "Applying..."
                            : "Apply Filters"}
                    </button>
                </div>

                <div className="ph-sort-group">
                    <button
                        type="button"
                        className="btn orng cp-settle-btn"
                        disabled={
                            selectedBills.length === 0 || controlsDisabled
                        }
                        onClick={() => setShowSettlementModal(true)}
                    >
                        <Banknote size={16} />
                        <span>Settle &amp; Pay</span>
                    </button>

                    <div className="ph-control-item">
                        <span className="ph-label">Sort by:</span>
                        <Select<SortOptionItem, false>
                            styles={sortSelectStyles}
                            options={SORT_OPTIONS}
                            value={selectedSortOption}
                            isSearchable={false}
                            isClearable={false}
                            isDisabled={controlsDisabled}
                            onChange={(opt) => {
                                if (opt) setSort(opt.value);
                            }}
                        />
                    </div>

                    <div className="ph-refresh-wrap">
                        <RefreshButton
                            disabled={controlsDisabled}
                            onClickHandler={handleRefresh}
                        />
                    </div>
                </div>
            </div>

            {/* Selected Item(s) Filter Chips (X appears on hover with smooth transition) */}
            {selectedChips.length > 0 && (
                <div
                    className="cp-chips-row"
                    aria-label="Selected item filters"
                >
                    <span className="cp-chips-label">Items:</span>
                    {selectedChips.map((chip) => (
                        <span key={chip.id} className="cp-chip">
                            <span className="cp-chip-label">{chip.name}</span>
                            <button
                                type="button"
                                className="cp-chip-remove"
                                aria-label={`Remove ${chip.name}`}
                                onClick={() => removeDraftItemId(chip.id)}
                            >
                                <X size={12} strokeWidth={2.5} />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Table */}
            <div className="ph-table-container">
                <TableHeader columns={tableColumns} />

                <div className="ph-table-body">
                    {!canView ? (
                        <div className="ph-locked-box">
                            <div className="ph-locked-icon">
                                <Lock size={26} />
                            </div>
                            <h3 className="ph-locked-title">
                                Credit Purchases view is restricted.
                            </h3>
                            <p className="ph-locked-desc">
                                Contact the Owner to enable viewing unpaid
                                credit purchases for your role.
                            </p>
                        </div>
                    ) : isLoading ? (
                        <div className="ph-state-box" role="status">
                            <div className="ph-spinner" />
                            <p className="ph-state-text">
                                Loading unpaid credit purchases...
                            </p>
                        </div>
                    ) : status === "error" ? (
                        <div className="ph-state-box" role="alert">
                            <p className="ph-state-text">
                                {error || "Failed to load credit purchases."}
                            </p>
                            <button
                                type="button"
                                className="btn orng"
                                onClick={() => fetchBills(true)}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : bills.length === 0 ? (
                        <div className="ph-state-box">
                            <p className="ph-state-text">
                                No unpaid credit purchases found
                            </p>
                        </div>
                    ) : (
                        bills.map((bill, index) => {
                            const billKey = getBillKey(bill);
                            const isSelected = Boolean(
                                selectedBillsMap[billKey],
                            );
                            const rowNumber = (page - 1) * limit + index + 1;
                            const itemsSummary = formatBillItemsSummary(
                                bill.billRows,
                                items,
                            );
                            const billTotal = calculateBillTotal(
                                bill.billRows,
                                bill.total,
                            );

                            return (
                                <div
                                    key={billKey}
                                    className={`ph-tr${
                                        isSelected ? " cp-tr--selected" : ""
                                    }`}
                                >
                                    <div
                                        className={`ph-cell ${tableColumns[0].alignment}`}
                                        style={{
                                            width: tableColumns[0].width,
                                            flexGrow: tableColumns[0].flex,
                                        }}
                                    >
                                        <label className="cp-checkbox-wrap">
                                            <input
                                                type="checkbox"
                                                className="cp-select-checkbox"
                                                aria-label={`Select credit purchase ${bill.billId}`}
                                                checked={isSelected}
                                                onChange={() =>
                                                    handleToggleRow(bill)
                                                }
                                            />
                                        </label>
                                    </div>

                                    <div
                                        className={`ph-cell mono ${tableColumns[1].alignment}`}
                                        style={{
                                            width: tableColumns[1].width,
                                            flexGrow: tableColumns[1].flex,
                                        }}
                                    >
                                        {formatRowNumber(rowNumber)}
                                    </div>

                                    <div
                                        className={`ph-cell mono bill-id-text ${tableColumns[2].alignment}`}
                                        style={{
                                            width: tableColumns[2].width,
                                            flexGrow: tableColumns[2].flex,
                                        }}
                                    >
                                        {bill.billId}
                                    </div>

                                    <div
                                        className={`ph-cell ${tableColumns[3].alignment}`}
                                        style={{
                                            width: tableColumns[3].width,
                                            flexGrow: tableColumns[3].flex,
                                        }}
                                    >
                                        {formatBillHistoryDate(
                                            bill.issuedAt || bill.createdAt,
                                        )}
                                    </div>

                                    <div
                                        className={`ph-cell ${tableColumns[4].alignment}`}
                                        style={{
                                            width: tableColumns[4].width,
                                            flexGrow: tableColumns[4].flex,
                                        }}
                                    >
                                        {bill.supplierName}
                                    </div>

                                    <div
                                        className={`ph-cell ${tableColumns[5].alignment}`}
                                        style={{
                                            width: tableColumns[5].width,
                                            flexGrow: tableColumns[5].flex,
                                            minWidth: 0,
                                            paddingRight: "12px",
                                        }}
                                        title={itemsSummary}
                                    >
                                        <span className="ph-items-text">
                                            {itemsSummary}
                                        </span>
                                    </div>

                                    <div
                                        className={`ph-cell ${tableColumns[6].alignment}`}
                                        style={{
                                            width: tableColumns[6].width,
                                            flexGrow: tableColumns[6].flex,
                                            paddingRight:
                                                tableColumns[6].paddingRight,
                                        }}
                                    >
                                        {formatPrice(billTotal)}
                                    </div>

                                    <div
                                        className={`ph-cell ${tableColumns[7].alignment}`}
                                        style={{
                                            width: tableColumns[7].width,
                                            flexGrow: tableColumns[7].flex,
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="btn orng ph-view-btn"
                                            onClick={() => handleViewBill(bill)}
                                        >
                                            <Eye size={14} />
                                            <span>View</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {selectedBills.length > 0 && (
                    <div className="div-total orng">
                        TOTAL CREDIT VALUE :{" "}
                        {formatPrice(selectedTotalCreditValue)}
                    </div>
                )}
            </div>

            {/* Footer & Pagination */}
            <div className="ph-footer">
                <div className="ph-records-count">
                    {totalCount} unpaid credit{" "}
                    {totalCount === 1 ? "purchase" : "purchases"} found
                </div>

                <div className="ph-pagination-bar">
                    <div className="ph-page-buttons">
                        <button
                            type="button"
                            className="ph-nav-btn"
                            disabled={controlsDisabled || page <= 1}
                            onClick={() => setPage(page - 1)}
                        >
                            Prev
                        </button>

                        {paginationItems.map((item, idx) =>
                            item === "..." ? (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="ph-page-ellipsis"
                                >
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={item}
                                    type="button"
                                    className={`ph-page-btn${item === page ? " active" : ""}`}
                                    disabled={controlsDisabled}
                                    onClick={() => setPage(item)}
                                >
                                    {item}
                                </button>
                            ),
                        )}

                        <button
                            type="button"
                            className="ph-nav-btn"
                            disabled={controlsDisabled || page >= totalPages}
                            onClick={() => setPage(page + 1)}
                        >
                            Next
                        </button>
                    </div>

                    <div className="ph-goto">
                        <span>Page</span>
                        <input
                            type="text"
                            inputMode="numeric"
                            aria-label="Go to page"
                            className="ph-goto-input"
                            value={pageInput}
                            disabled={controlsDisabled}
                            onFocus={() => {
                                originPageRef.current = page;
                            }}
                            onChange={(e) => setPageInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.currentTarget.blur();
                                } else if (e.key === "Escape") {
                                    setPageInput(String(originPageRef.current));
                                    e.currentTarget.blur();
                                }
                            }}
                            onBlur={commitPageInput}
                        />
                        <span>of {totalPages}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CreditPurchases;
