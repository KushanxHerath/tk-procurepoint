import { useEffect, useMemo, useRef, useState } from "react";
import Select, { type StylesConfig } from "react-select";
import { Eye } from "lucide-react";
import DateRangePicker from "../../Components/DateRangePicker/DateRangePicker";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import { useSupplierStore } from "../../stores/supplierStore";
import { useItemStore } from "../../stores/itemStore";
import {
    areDateRangesEqual,
    usePurchaseHistoryStore,
} from "../../stores/purchaseHistoryStore";
import type { BillResponse, BillSortOption } from "../../types/billTypes";
import {
    calculateBillTotal,
    formatBillHistoryDate,
    formatBillItemsSummary,
    formatPhoneNumber,
    formatPrice,
    formatRowNumber,
} from "../../utility/formatting";
import "./PurchaseHistory.css";

interface SupplierOption {
    value: string;
    label: string;
    name: string;
    rawPhone: string;
    formattedPhone: string;
}

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

const SORT_OPTIONS: { value: BillSortOption; label: string }[] = [
    { value: "date_desc", label: "Date (Latest - Old)" },
    { value: "date_asc", label: "Date (Old - Latest)" },
    { value: "supplier_asc", label: "Supplier A-Z" },
    { value: "supplier_desc", label: "Supplier Z-A" },
    { value: "total_desc", label: "Paid Value (Highest - Lowest)" },
    { value: "total_asc", label: "Paid Value (Lowest - Highest)" },
];

const TABLE_COLUMNS: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Bill Id", width: "150px", flex: 0, alignment: "al" },
    { colName: "Date", width: "130px", flex: 0, alignment: "al" },
    { colName: "Supplier", width: "190px", flex: 0, alignment: "al" },
    { colName: "Items", width: "220px", flex: 1, alignment: "al" },
    { colName: "Total", width: "150px", flex: 0, alignment: "ar" },
    { colName: "View", width: "95px", flex: 0, alignment: "ac" },
];

const supplierSelectStyles: StylesConfig<SupplierOption, false> = {
    control: (base, state) => ({
        ...base,
        minHeight: "38px",
        height: "38px",
        width: "280px",
        fontSize: "14px",
        backgroundColor: "#f5f5f5",
        borderRadius: "6px",
        borderColor: state.isFocused ? "#fd6100" : "#b9b9b9",
        boxShadow: state.isFocused
            ? "0 0 0 3px rgba(253, 97, 0, 0.15)"
            : "none",
        cursor: state.isDisabled ? "not-allowed" : "pointer",
        "&:hover": {
            borderColor: state.isFocused ? "#fd6100" : "#8f8f8f",
        },
    }),
    valueContainer: (base) => ({
        ...base,
        height: "36px",
        padding: "0 10px",
    }),
    input: (base) => ({
        ...base,
        margin: 0,
        padding: 0,
        color: "#3b322b",
        fontWeight: 500,
    }),
    singleValue: (base) => ({
        ...base,
        color: "#3b322b",
        fontWeight: 500,
    }),
    placeholder: (base) => ({
        ...base,
        color: "#3b322b",
        fontWeight: 500,
    }),
    indicatorsContainer: (base) => ({
        ...base,
        height: "36px",
    }),
    dropdownIndicator: (base) => ({
        ...base,
        padding: "0 6px",
        color: "#8b7d75",
        "&:hover": {
            color: "#fd6100",
        },
    }),
    clearIndicator: (base) => ({
        ...base,
        padding: "0 4px",
        color: "#8b7d75",
        "&:hover": {
            color: "#fd6100",
        },
    }),
    menu: (base) => ({
        ...base,
        width: "300px",
        borderRadius: "6px",
        border: "1px solid #d9d9d9",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
        zIndex: 30,
    }),
    option: (base, state) => ({
        ...base,
        fontSize: "14px",
        padding: "8px 12px",
        cursor: "pointer",
        backgroundColor: state.isSelected
            ? "#fd6100"
            : state.isFocused
              ? "#fff7e9"
              : "#ffffff",
        color: state.isSelected ? "#ffffff" : "#3b322b",
        "&:active": {
            backgroundColor: state.isSelected ? "#fd6100" : "#fde2cf",
        },
    }),
};

/**
 * Builds the pagination sequence with ellipses matching the reference bar:
 * e.g. [1, 2, 3, "...", 10]
 */
function buildPaginationItems(
    currentPage: number,
    totalPages: number,
): (number | "...")[] {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (currentPage <= 2) {
        return [1, 2, 3, "...", totalPages];
    }

    if (currentPage === 3) {
        return [1, 2, 3, 4, "...", totalPages];
    }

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

function PurchaseHistory() {
    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);

    const draftSupplierId = usePurchaseHistoryStore(
        (state) => state.draftSupplierId,
    );
    const draftDateRange = usePurchaseHistoryStore(
        (state) => state.draftDateRange,
    );
    const appliedSupplierId = usePurchaseHistoryStore(
        (state) => state.appliedSupplierId,
    );
    const appliedDateRange = usePurchaseHistoryStore(
        (state) => state.appliedDateRange,
    );
    const sort = usePurchaseHistoryStore((state) => state.sort);
    const page = usePurchaseHistoryStore((state) => state.page);
    const limit = usePurchaseHistoryStore((state) => state.limit);
    const bills = usePurchaseHistoryStore((state) => state.bills);
    const totalCount = usePurchaseHistoryStore((state) => state.totalCount);
    const status = usePurchaseHistoryStore((state) => state.status);
    const error = usePurchaseHistoryStore((state) => state.error);

    const setDraftSupplierId = usePurchaseHistoryStore(
        (state) => state.setDraftSupplierId,
    );
    const setDraftDateRange = usePurchaseHistoryStore(
        (state) => state.setDraftDateRange,
    );
    const applyFilters = usePurchaseHistoryStore((state) => state.applyFilters);
    const setSort = usePurchaseHistoryStore((state) => state.setSort);
    const setPage = usePurchaseHistoryStore((state) => state.setPage);
    const fetchBills = usePurchaseHistoryStore((state) => state.fetchBills);

    const isLoading = status === "loading";
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const isFilterDirty = useMemo(() => {
        return (
            draftSupplierId !== appliedSupplierId ||
            !areDateRangesEqual(draftDateRange, appliedDateRange)
        );
    }, [draftSupplierId, appliedSupplierId, draftDateRange, appliedDateRange]);

    // Fetch once on first visit; global store keeps state when navigating away and back
    useEffect(() => {
        fetchBills(false);
    }, [fetchBills]);

    // Build supplier options including Unknown supplier if not already present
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
        if (!draftSupplierId) return null;
        return (
            supplierOptions.find((opt) => opt.value === draftSupplierId) ?? null
        );
    }, [draftSupplierId, supplierOptions]);

    // "Go to Page" input handling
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
        if (parsed !== page) {
            setPage(parsed);
        }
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

    return (
        <div className="ph-page">
            {/* Top Line: Filters & Sorting */}
            <div className="ph-toolbar">
                <div className="ph-filters-group">
                    <div className="ph-control-item">
                        <span className="ph-label">Supplier:</span>
                        <Select<SupplierOption, false>
                            styles={supplierSelectStyles}
                            options={supplierOptions}
                            value={selectedSupplierOption}
                            isClearable
                            isDisabled={isLoading}
                            placeholder="All Suppliers"
                            noOptionsMessage={() => "No matching supplier"}
                            onChange={(option) =>
                                setDraftSupplierId(option?.value ?? "")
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
                                        <span className="ph-supplier-phone">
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
                            disabled={isLoading}
                        />
                    </div>

                    <button
                        type="button"
                        className="btn orng ph-apply-btn"
                        disabled={!isFilterDirty || isLoading}
                        onClick={applyFilters}
                    >
                        {isLoading && isFilterDirty
                            ? "Applying..."
                            : "Apply Filters"}
                    </button>
                </div>

                <div className="ph-sort-group">
                    <div className="ph-control-item">
                        <label htmlFor="ph-sort-select" className="ph-label">
                            Sort by:
                        </label>
                        <select
                            id="ph-sort-select"
                            className="ph-sort-select"
                            value={sort}
                            disabled={isLoading}
                            onChange={(e) =>
                                setSort(e.target.value as BillSortOption)
                            }
                        >
                            {SORT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="ph-refresh-wrap">
                        <RefreshButton
                            disabled={isLoading}
                            onClickHandler={() => {
                                if (!isLoading) {
                                    fetchBills(true);
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Middle: Scrollable Purchase Records Table */}
            <div className="ph-table-container">
                <TableHeader columns={TABLE_COLUMNS} />

                <div className="ph-table-body">
                    {isLoading ? (
                        <div className="ph-state-box" role="status">
                            <div className="ph-spinner" />
                            <p className="ph-state-text">
                                Loading purchase records...
                            </p>
                        </div>
                    ) : status === "error" ? (
                        <div className="ph-state-box" role="alert">
                            <p className="ph-state-text">
                                {error || "Failed to load purchase records."}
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
                            <p className="ph-state-text">No result found</p>
                        </div>
                    ) : (
                        bills.map((bill, index) => {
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
                                <div key={bill._id || bill.billId} className="ph-tr">
                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[0].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[0].width,
                                            flexGrow: TABLE_COLUMNS[0].flex,
                                        }}
                                    >
                                        {formatRowNumber(rowNumber)}
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[1].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[1].width,
                                            flexGrow: TABLE_COLUMNS[1].flex,
                                        }}
                                    >
                                        {bill.billId}
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[2].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[2].width,
                                            flexGrow: TABLE_COLUMNS[2].flex,
                                        }}
                                    >
                                        {formatBillHistoryDate(bill.createdAt)}
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[3].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[3].width,
                                            flexGrow: TABLE_COLUMNS[3].flex,
                                        }}
                                    >
                                        {bill.supplierName}
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[4].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[4].width,
                                            flexGrow: TABLE_COLUMNS[4].flex,
                                            minWidth: 0,
                                        }}
                                        title={itemsSummary}
                                    >
                                        <span className="ph-items-text">
                                            {itemsSummary}
                                        </span>
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[5].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[5].width,
                                            flexGrow: TABLE_COLUMNS[5].flex,
                                        }}
                                    >
                                        {formatPrice(billTotal)}
                                    </div>

                                    <div
                                        className={`ph-cell ${TABLE_COLUMNS[6].alignment}`}
                                        style={{
                                            width: TABLE_COLUMNS[6].width,
                                            flexGrow: TABLE_COLUMNS[6].flex,
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="btn ph-view-btn"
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
            </div>

            {/* Bottom: Record Count & Pagination Bar */}
            <div className="ph-footer">
                <div className="ph-records-count">
                    {totalCount} purchase{" "}
                    {totalCount === 1 ? "record" : "records"} found
                </div>

                <div className="ph-pagination-bar">
                    <div className="ph-page-buttons">
                        <button
                            type="button"
                            className="ph-nav-btn"
                            disabled={isLoading || page <= 1}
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
                                    disabled={isLoading}
                                    onClick={() => setPage(item)}
                                >
                                    {item}
                                </button>
                            ),
                        )}

                        <button
                            type="button"
                            className="ph-nav-btn"
                            disabled={isLoading || page >= totalPages}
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
                            disabled={isLoading}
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

export default PurchaseHistory;
