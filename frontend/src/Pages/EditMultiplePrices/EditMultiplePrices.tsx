import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import {
    ArrowLeft,
    Check,
    RotateCcw,
    Search,
    ShieldCheck,
    X,
} from "lucide-react";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import { useItemStore } from "../../stores/itemStore";
import { usePermissionStore } from "../../stores/permissionStore";
import {
    getComputerTodayDateStr,
    useDailyPriceStore,
} from "../../stores/dailyPriceStore";
import {
    bulkUpdateItemPrices,
    type BulkItemPriceUpdateEntry,
} from "../../services/itemService";
import type { Item } from "../../types/types";
import {
    formatItemCode,
    formatPrice,
    formatRowNumber,
    parsePriceInput,
    roundToTwoDecimals,
    stripPriceCommas,
} from "../../utility/formatting";
import { matchesItemPhoneticQuery } from "../../utility/sinhalaPhonetics";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";
import "../POB/BillRow/BillRow.css";
import "./EditMultiplePrices.css";

type SortKey =
    | "updatedAt_desc"
    | "updatedAt_asc"
    | "name_asc"
    | "name_desc"
    | "code_asc"
    | "price_desc"
    | "price_asc";

interface SortOption {
    value: SortKey;
    label: string;
}

const SORT_OPTIONS: SortOption[] = [
    { value: "updatedAt_desc", label: "Last Modified (Latest First)" },
    { value: "updatedAt_asc", label: "Last Modified (Oldest First)" },
    { value: "name_asc", label: "Name A-Z" },
    { value: "name_desc", label: "Name Z-A" },
    { value: "code_asc", label: "Code (Low - High)" },
    { value: "price_desc", label: "Unit Price (High - Low)" },
    { value: "price_asc", label: "Unit Price (Low - High)" },
];

const sortSelectStyles = createUnifiedSelectStyles<SortOption>({
    width: "250px",
    menuWidth: "260px",
});

interface RowDraft {
    unitPriceText: string;
    minText: string;
    maxText: string;
}

interface RowValidation {
    isUnitPriceChanged: boolean;
    isMinChanged: boolean;
    isMaxChanged: boolean;
    isRowChanged: boolean;
    unitPriceError: string | null;
    minError: string | null;
    maxError: string | null;
    hasError: boolean;
    parsedUnitPrice: number;
    parsedMin: number;
    parsedMax: number;
}

function buildInitialDrafts(items: Item[]): Record<string, RowDraft> {
    const map: Record<string, RowDraft> = {};
    for (const item of items) {
        if (!item._id) continue;
        const currPrice = roundToTwoDecimals(item.unitPrice);
        const currMin = roundToTwoDecimals(
            item.minUnitPrice ?? item.unitPrice,
        );
        const currMax = roundToTwoDecimals(
            item.maxUnitPrice ?? item.unitPrice,
        );
        map[item._id] = {
            unitPriceText: formatPrice(currPrice),
            minText: formatPrice(currMin),
            maxText: formatPrice(currMax),
        };
    }
    return map;
}

function evaluateRow(
    item: Item,
    draft: RowDraft | undefined,
    isOwner: boolean,
): RowValidation {
    const origPrice = roundToTwoDecimals(item.unitPrice);
    const hasOrigMin =
        typeof item.minUnitPrice === "number" &&
        Number.isFinite(item.minUnitPrice);
    const hasOrigMax =
        typeof item.maxUnitPrice === "number" &&
        Number.isFinite(item.maxUnitPrice);
    const origMin = hasOrigMin ? roundToTwoDecimals(item.minUnitPrice!) : 0;
    const origMax = hasOrigMax
        ? roundToTwoDecimals(item.maxUnitPrice!)
        : origPrice;

    const rawPrice = draft?.unitPriceText ?? formatPrice(origPrice);
    const rawMin = draft?.minText ?? formatPrice(origMin);
    const rawMax = draft?.maxText ?? formatPrice(origMax);

    const parsedRawPrice = parsePriceInput(rawPrice);
    const parsedUnitPrice = !Number.isFinite(parsedRawPrice)
        ? NaN
        : roundToTwoDecimals(parsedRawPrice);

    const parsedRawMin = parsePriceInput(rawMin);
    const parsedMin = isOwner
        ? !Number.isFinite(parsedRawMin)
            ? NaN
            : roundToTwoDecimals(parsedRawMin)
        : origMin;

    const parsedRawMax = parsePriceInput(rawMax);
    const parsedMax = isOwner
        ? !Number.isFinite(parsedRawMax)
            ? NaN
            : roundToTwoDecimals(parsedRawMax)
        : origMax;

    const isUnitPriceChanged =
        rawPrice.trim() === "" ||
        !Number.isFinite(parsedUnitPrice) ||
        parsedUnitPrice !== origPrice;
    const isMinChanged =
        isOwner &&
        (rawMin.trim() === "" ||
            !Number.isFinite(parsedMin) ||
            parsedMin !== origMin);
    const isMaxChanged =
        isOwner &&
        (rawMax.trim() === "" ||
            !Number.isFinite(parsedMax) ||
            parsedMax !== origMax);

    let minError: string | null = null;
    let maxError: string | null = null;
    let unitPriceError: string | null = null;

    if (isOwner) {
        if (!Number.isFinite(parsedMin) || parsedMin < 0) {
            minError = "Enter a valid Min Unit Price";
        }
        if (!Number.isFinite(parsedMax) || parsedMax <= 0) {
            maxError = "Enter a valid Max Unit Price";
        }
        if (
            !minError &&
            !maxError &&
            parsedMin > parsedMax
        ) {
            minError = "Min cannot exceed Max";
            maxError = "Max cannot be less than Min";
        }
    }

    if (!Number.isFinite(parsedUnitPrice) || parsedUnitPrice <= 0) {
        unitPriceError = "Unit Price must be greater than 0.00";
    } else if (
        (isOwner || (hasOrigMin && hasOrigMax)) &&
        Number.isFinite(parsedMin) &&
        Number.isFinite(parsedMax) &&
        parsedMin <= parsedMax
    ) {
        if (parsedUnitPrice < parsedMin || parsedUnitPrice > parsedMax) {
            unitPriceError = `Allowed range: ${formatPrice(parsedMin)} - ${formatPrice(parsedMax)}`;
        }
    }

    const isRowChanged = isUnitPriceChanged || isMinChanged || isMaxChanged;
    const hasError = Boolean(unitPriceError || minError || maxError);

    return {
        isUnitPriceChanged,
        isMinChanged,
        isMaxChanged,
        isRowChanged,
        unitPriceError,
        minError,
        maxError,
        hasError,
        parsedUnitPrice,
        parsedMin,
        parsedMax,
    };
}

function BulkAuthModal({
    modifiedCount,
    submitting,
    error,
    onClose,
    onSubmit,
}: {
    modifiedCount: number;
    submitting: boolean;
    error: string | null;
    onClose: () => void;
    onSubmit: (username: string, password: string) => void;
}) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);

    function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!username.trim() || !password) {
            setLocalError("Please enter both username and password.");
            return;
        }
        setLocalError(null);
        onSubmit(username.trim(), password);
    }

    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal edit"
                style={{ width: "410px" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-auth-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="bulk-auth-title">Authorization Required</h3>
                    <p style={{ fontSize: "13.5px", color: "#574c45" }}>
                        Updating {modifiedCount}{" "}
                        {modifiedCount === 1 ? "item price" : "item prices"}
                    </p>
                </div>

                <div className="div-form modal">
                    <form onSubmit={handleFormSubmit} noValidate>
                        <div className="auth-credential-box">
                            <div className="auth-credential-header">
                                <ShieldCheck
                                    size={18}
                                    className="auth-credential-icon"
                                />
                                <span className="auth-credential-title">
                                    Authorized Manager / Owner Permission is
                                    required
                                </span>
                            </div>

                            <div className="div-input">
                                <label htmlFor="bulk-auth-user">
                                    Username:
                                </label>
                                <input
                                    id="bulk-auth-user"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Enter Manager or Owner username"
                                    value={username}
                                    disabled={submitting}
                                    onChange={(e) =>
                                        setUsername(e.target.value)
                                    }
                                />
                            </div>

                            <div className="div-input">
                                <label htmlFor="bulk-auth-pass">
                                    Password:
                                </label>
                                <input
                                    id="bulk-auth-pass"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="Enter password"
                                    value={password}
                                    disabled={submitting}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {(localError || error) && (
                                <p role="alert">
                                    &#8226; {localError || error}
                                </p>
                            )}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                disabled={submitting}
                                onClick={onClose}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn emp-btn-blue"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Updating..."
                                    : "Authorize & Update"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function EditMultiplePrices() {
    const navigate = useNavigate();
    const items = useItemStore((state) => state.items);
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
    const isOwner = usePermissionStore((state) =>
        state.can("editItemLimitsDirect"),
    );
    const isCashier = !usePermissionStore((state) =>
        state.can("editItemUnitPriceDirect"),
    );

    const [searchQuery, setSearchQuery] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("updatedAt_desc");
    const [drafts, setDrafts] = useState<Record<string, RowDraft>>(() =>
        buildInitialDrafts(items),
    );
    // Rows promoted to top once modified & blurred/entered (prevents focus loss while typing)
    const [promotedOrder, setPromotedOrder] = useState<string[]>([]);
    const [resetting, setResetting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [authModalError, setAuthModalError] = useState<string | null>(null);

    const priceInputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

    // Keep drafts initialized when items first load from store
    useEffect(() => {
        setDrafts((prev) => {
            const next = { ...prev };
            let changed = false;
            for (const item of items) {
                if (!item._id || next[item._id]) continue;
                next[item._id] = {
                    unitPriceText: formatPrice(
                        roundToTwoDecimals(item.unitPrice),
                    ),
                    minText: formatPrice(
                        roundToTwoDecimals(
                            item.minUnitPrice ?? item.unitPrice,
                        ),
                    ),
                    maxText: formatPrice(
                        roundToTwoDecimals(
                            item.maxUnitPrice ?? item.unitPrice,
                        ),
                    ),
                };
                changed = true;
            }
            return changed ? next : prev;
        });
    }, [items]);

    const validationsById = useMemo(() => {
        const map = new Map<string, RowValidation>();
        for (const item of items) {
            if (!item._id) continue;
            map.set(item._id, evaluateRow(item, drafts[item._id], isOwner));
        }
        return map;
    }, [items, drafts, isOwner]);

    const { modifiedItems, invalidCount } = useMemo(() => {
        const modified: Item[] = [];
        let inv = 0;
        for (const item of items) {
            if (!item._id) continue;
            const v = validationsById.get(item._id);
            if (!v) continue;
            if (v.hasError) inv++;
            if (v.isRowChanged) modified.push(item);
        }
        return { modifiedItems: modified, invalidCount: inv };
    }, [items, validationsById]);

    const displayedItems = useMemo(() => {
        const trimmed = searchQuery.trim();
        const codeQuery = trimmed.replace(/^#/, "").toLowerCase();

        const filtered = !trimmed
            ? [...items]
            : items.filter((item) => {
                  const formattedCode = formatItemCode(
                      item.code ?? 0,
                  ).toLowerCase();
                  if (formattedCode.includes(codeQuery)) return true;
                  return matchesItemPhoneticQuery(item.name, trimmed);
              });

        const baseCompare = (a: Item, b: Item): number => {
            switch (sortKey) {
                case "updatedAt_desc":
                    return (
                        new Date(b.updatedAt || 0).getTime() -
                        new Date(a.updatedAt || 0).getTime()
                    );
                case "updatedAt_asc":
                    return (
                        new Date(a.updatedAt || 0).getTime() -
                        new Date(b.updatedAt || 0).getTime()
                    );
                case "name_asc":
                    return a.name.localeCompare(b.name);
                case "name_desc":
                    return b.name.localeCompare(a.name);
                case "code_asc":
                    return (a.code ?? 0) - (b.code ?? 0);
                case "price_desc":
                    return (b.unitPrice ?? 0) - (a.unitPrice ?? 0);
                case "price_asc":
                    return (a.unitPrice ?? 0) - (b.unitPrice ?? 0);
                default:
                    return 0;
            }
        };

        return filtered.sort((a, b) => {
            const idA = a._id || "";
            const idB = b._id || "";
            const idxA = promotedOrder.indexOf(idA);
            const idxB = promotedOrder.indexOf(idB);
            const isPromA = idxA !== -1;
            const isPromB = idxB !== -1;

            if (isPromA && isPromB) return idxA - idxB;
            if (isPromA) return -1;
            if (isPromB) return 1;
            return baseCompare(a, b);
        });
    }, [items, searchQuery, sortKey, promotedOrder]);

    const columns = useMemo<Column[]>(() => {
        const base: Column[] = [
            { colName: "No.", width: "60px", flex: 0, alignment: "al" },
            { colName: "Code", width: "85px", flex: 0, alignment: "al" },
            { colName: "Item Name", width: "180px", flex: 1, alignment: "al" },
            {
                colName: "Current UPrice",
                width: "130px",
                flex: 0,
                alignment: "ac",
            },
            {
                colName: "New UPrice",
                width: "130px",
                flex: 0,
                alignment: "ac",
            },
        ];

        if (isOwner) {
            base.push(
                {
                    colName: "Current Min",
                    width: "118px",
                    flex: 0,
                    alignment: "ac",
                },
                {
                    colName: "New Min",
                    width: "118px",
                    flex: 0,
                    alignment: "ac",
                },
                {
                    colName: "Current Max",
                    width: "118px",
                    flex: 0,
                    alignment: "ac",
                },
                {
                    colName: "New Max",
                    width: "118px",
                    flex: 0,
                    alignment: "ac",
                },
            );
        }

        return base;
    }, [isOwner]);

    function handleDraftFieldChange(
        itemId: string,
        field: keyof RowDraft,
        rawInput: string,
    ) {
        const raw = stripPriceCommas(rawInput);
        if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
        setDrafts((prev) => ({
            ...prev,
            [itemId]: {
                ...(prev[itemId] || {
                    unitPriceText: "0.00",
                    minText: "0.00",
                    maxText: "0.00",
                }),
                [field]: raw,
            },
        }));
    }

    function commitFieldBlur(item: Item, field: keyof RowDraft) {
        if (!item._id) return;
        const itemId = item._id;
        const currentDraft = drafts[itemId];
        if (!currentDraft) return;

        const raw = currentDraft[field];
        const numeric = parsePriceInput(raw);
        const parsed = !Number.isFinite(numeric)
            ? 0
            : roundToTwoDecimals(numeric);
        const formatted = formatPrice(Number.isFinite(parsed) ? parsed : 0);

        const nextDraft: RowDraft = {
            ...currentDraft,
            [field]: formatted,
        };

        setDrafts((prev) => ({
            ...prev,
            [itemId]: nextDraft,
        }));

        const nextValidation = evaluateRow(item, nextDraft, isOwner);
        setPromotedOrder((prev) => {
            const without = prev.filter((id) => id !== itemId);
            if (nextValidation.isRowChanged) {
                return [itemId, ...without];
            }
            return without;
        });
    }

    function handleEnterOnNewPrice(item: Item, rowIndex: number) {
        commitFieldBlur(item, "unitPriceText");
        const nextItem = displayedItems[rowIndex + 1];
        if (nextItem?._id) {
            setTimeout(() => {
                const nextEl = priceInputRefs.current.get(nextItem._id!);
                nextEl?.focus();
                nextEl?.select();
            }, 20);
        }
    }

    async function handleReset() {
        setResetting(true);
        try {
            await loadItemsToStore(true);
            const freshItems = useItemStore.getState().items;
            setDrafts(buildInitialDrafts(freshItems));
            setPromotedOrder([]);
            setSearchQuery("");
            showSuccessToast("Item prices refreshed and reset.");
        } finally {
            setResetting(false);
        }
    }

    async function executeBulkUpdate(credentials?: {
        authUsername: string;
        authPassword: string;
    }) {
        if (modifiedItems.length === 0 || invalidCount > 0) return;

        const updates: BulkItemPriceUpdateEntry[] = modifiedItems
            .filter((item) => Boolean(item._id))
            .map((item) => {
                const v = validationsById.get(item._id!)!;
                return {
                    _id: item._id!,
                    unitPrice: v.parsedUnitPrice,
                    ...(isOwner
                        ? {
                              minUnitPrice: v.parsedMin,
                              maxUnitPrice: v.parsedMax,
                          }
                        : {}),
                };
            });

        setSubmitting(true);
        setAuthModalError(null);
        try {
            const today = getComputerTodayDateStr();
            const res = await bulkUpdateItemPrices({
                updates,
                date: today,
                ...(credentials ?? {}),
            });

            if (res?.data) {
                useItemStore.getState().setItems(res.data);
                localStorage.setItem("items", JSON.stringify(res.data));
                setDrafts(buildInitialDrafts(res.data));
            } else {
                await loadItemsToStore(true);
                setDrafts(buildInitialDrafts(useItemStore.getState().items));
            }

            useDailyPriceStore.getState().markUpdatedLocally(today);
            setPromotedOrder([]);
            setShowAuthModal(false);
            showSuccessToast(
                res?.message ||
                    `Updated ${updates.length} item unit ${updates.length === 1 ? "price" : "prices"} successfully.`,
            );
        } catch (err: unknown) {
            let message = "Failed to update unit prices.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }

            if (showAuthModal) {
                setAuthModalError(message);
            } else {
                showErrorToast(message);
            }
        } finally {
            setSubmitting(false);
        }
    }

    function handleUpdateClick() {
        if (modifiedItems.length === 0 || invalidCount > 0 || submitting) {
            return;
        }
        if (isCashier) {
            setAuthModalError(null);
            setShowAuthModal(true);
        } else {
            executeBulkUpdate();
        }
    }

    const selectedSortOption =
        SORT_OPTIONS.find((o) => o.value === sortKey) ?? SORT_OPTIONS[0];

    const isUpdateDisabled =
        modifiedItems.length === 0 || invalidCount > 0 || submitting;

    return (
        <div className="emp-page">
            {showAuthModal && (
                <BulkAuthModal
                    modifiedCount={modifiedItems.length}
                    submitting={submitting}
                    error={authModalError}
                    onClose={() => {
                        setShowAuthModal(false);
                        setAuthModalError(null);
                    }}
                    onSubmit={(authUsername, authPassword) =>
                        executeBulkUpdate({ authUsername, authPassword })
                    }
                />
            )}

            {/* Top Options Bar */}
            <div className="emp-toolbar">
                <div className="emp-toolbar-left">
                    <button
                        type="button"
                        className="btn bo emp-toolbar-btn"
                        onClick={() => navigate("/items")}
                    >
                        <ArrowLeft size={15} />
                        <span>Back</span>
                    </button>

                    <div className="page-search-wrapper" style={{ width: "300px" }}>
                        <span className="page-search-icon">
                            <Search size={16} />
                        </span>
                        <input
                            type="text"
                            className="page-search-input"
                            style={{ height: "38px" }}
                            placeholder="Search items by name, Sinhala, or Singlish..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                className="page-search-clear"
                                aria-label="Clear search"
                                onClick={() => setSearchQuery("")}
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <div className="emp-control-item">
                        <span className="emp-label">Sort by:</span>
                        <Select<SortOption, false>
                            styles={sortSelectStyles}
                            options={SORT_OPTIONS}
                            value={selectedSortOption}
                            isSearchable={false}
                            isClearable={false}
                            onChange={(opt) => {
                                if (opt) setSortKey(opt.value);
                            }}
                        />
                    </div>
                </div>

                <div className="emp-toolbar-right">
                    <button
                        type="button"
                        className="btn bo emp-toolbar-btn"
                        disabled={resetting || submitting}
                        onClick={handleReset}
                    >
                        <RotateCcw size={15} />
                        <span>{resetting ? "Resetting..." : "Reset"}</span>
                    </button>

                    <button
                        type="button"
                        className={`btn emp-toolbar-btn ${
                            isCashier ? "emp-btn-blue" : "orng"
                        }`}
                        disabled={isUpdateDisabled}
                        title={
                            isCashier
                                ? "Requires Manager or Owner credentials"
                                : undefined
                        }
                        onClick={handleUpdateClick}
                    >
                        {isCashier ? (
                            <ShieldCheck size={16} />
                        ) : (
                            <Check size={16} />
                        )}
                        <span>
                            {submitting
                                ? "Updating..."
                                : modifiedItems.length > 0
                                  ? `Update (${modifiedItems.length})`
                                  : "Update"}
                        </span>
                    </button>
                </div>
            </div>

            {/* Scrollable Table */}
            <div className="emp-table-container">
                <TableHeader columns={columns} />

                <div className="emp-table-body">
                    {displayedItems.length === 0 ? (
                        <div className="table-empty-state">No result found</div>
                    ) : (
                        displayedItems.map((item, idx) => {
                            const id = item._id || String(idx);
                            const draft = drafts[id];
                            const v = validationsById.get(id);

                            const rowClass = v?.hasError
                                ? "emp-row emp-row--invalid"
                                : v?.isRowChanged
                                  ? "emp-row emp-row--changed"
                                  : "emp-row";

                            const priceRangeHint =
                                v && Number.isFinite(v.parsedMin) && Number.isFinite(v.parsedMax)
                                    ? `Allowed range: ${formatPrice(v.parsedMin)} - ${formatPrice(v.parsedMax)}`
                                    : undefined;

                            return (
                                <div key={id} className={rowClass}>
                                    <div
                                        className="emp-cell mono al"
                                        style={{
                                            width: columns[0].width,
                                            flexGrow: columns[0].flex,
                                        }}
                                    >
                                        {formatRowNumber(idx + 1)}
                                    </div>

                                    <div
                                        className="emp-cell mono al"
                                        style={{
                                            width: columns[1].width,
                                            flexGrow: columns[1].flex,
                                        }}
                                    >
                                        {formatItemCode(item.code ?? 0)}
                                    </div>

                                    <div
                                        className="emp-cell al"
                                        style={{
                                            width: columns[2].width,
                                            flexGrow: columns[2].flex,
                                            paddingRight: "10px",
                                        }}
                                    >
                                        {item.name}
                                    </div>

                                    {/* Current UPrice (disabled) */}
                                    <div
                                        className="emp-cell ac"
                                        style={{
                                            width: columns[3].width,
                                            flexGrow: columns[3].flex,
                                        }}
                                    >
                                        <input
                                            type="text"
                                            className="emp-input mono"
                                            value={formatPrice(item.unitPrice)}
                                            disabled
                                            tabIndex={-1}
                                        />
                                    </div>

                                    {/* New UPrice */}
                                    <div
                                        className="emp-cell ac"
                                        style={{
                                            width: columns[4].width,
                                            flexGrow: columns[4].flex,
                                        }}
                                    >
                                        <span
                                            className={`bill-row-tooltip-wrap ${
                                                v?.unitPriceError
                                                    ? "bill-row-tooltip-wrap--invalid"
                                                    : "bill-row-tooltip-wrap--valid"
                                            }`}
                                            data-tooltip-text={
                                                v?.unitPriceError ||
                                                priceRangeHint
                                            }
                                        >
                                            <input
                                                ref={(el) => {
                                                    if (el) {
                                                        priceInputRefs.current.set(
                                                            id,
                                                            el,
                                                        );
                                                    } else {
                                                        priceInputRefs.current.delete(
                                                            id,
                                                        );
                                                    }
                                                }}
                                                type="text"
                                                inputMode="decimal"
                                                className={`emp-input mono${
                                                    v?.unitPriceError
                                                        ? " emp-input--invalid"
                                                        : v?.isUnitPriceChanged
                                                          ? " emp-input--changed"
                                                          : ""
                                                }`}
                                                value={
                                                    draft?.unitPriceText ??
                                                    formatPrice(item.unitPrice)
                                                }
                                                onFocus={(e) =>
                                                    e.currentTarget.select()
                                                }
                                                onClick={(e) =>
                                                    e.currentTarget.select()
                                                }
                                                onMouseUp={(e) =>
                                                    e.preventDefault()
                                                }
                                                onChange={(e) =>
                                                    handleDraftFieldChange(
                                                        id,
                                                        "unitPriceText",
                                                        e.target.value,
                                                    )
                                                }
                                                onBlur={() =>
                                                    commitFieldBlur(
                                                        item,
                                                        "unitPriceText",
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        handleEnterOnNewPrice(
                                                            item,
                                                            idx,
                                                        );
                                                    }
                                                }}
                                            />
                                        </span>
                                    </div>

                                    {/* Owner-only Min & Max columns */}
                                    {isOwner && (
                                        <>
                                            <div
                                                className="emp-cell ac"
                                                style={{
                                                    width: columns[5].width,
                                                    flexGrow: columns[5].flex,
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    className="emp-input mono"
                                                    value={formatPrice(
                                                        item.minUnitPrice ??
                                                            item.unitPrice,
                                                    )}
                                                    disabled
                                                    tabIndex={-1}
                                                />
                                            </div>

                                            <div
                                                className="emp-cell ac"
                                                style={{
                                                    width: columns[6].width,
                                                    flexGrow: columns[6].flex,
                                                }}
                                            >
                                                <span
                                                    className={`bill-row-tooltip-wrap${
                                                        v?.minError
                                                            ? " bill-row-tooltip-wrap--invalid"
                                                            : ""
                                                    }`}
                                                    data-tooltip-text={
                                                        v?.minError || undefined
                                                    }
                                                >
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        className={`emp-input mono${
                                                            v?.minError
                                                                ? " emp-input--invalid"
                                                                : v?.isMinChanged
                                                                  ? " emp-input--changed"
                                                                  : ""
                                                        }`}
                                                        value={
                                                            draft?.minText ??
                                                            formatPrice(
                                                                item.minUnitPrice ??
                                                                    item.unitPrice,
                                                            )
                                                        }
                                                        onFocus={(e) =>
                                                            e.currentTarget.select()
                                                        }
                                                        onClick={(e) =>
                                                            e.currentTarget.select()
                                                        }
                                                        onMouseUp={(e) =>
                                                            e.preventDefault()
                                                        }
                                                        onChange={(e) =>
                                                            handleDraftFieldChange(
                                                                id,
                                                                "minText",
                                                                e.target.value,
                                                            )
                                                        }
                                                        onBlur={() =>
                                                            commitFieldBlur(
                                                                item,
                                                                "minText",
                                                            )
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (
                                                                e.key ===
                                                                "Enter"
                                                            ) {
                                                                e.preventDefault();
                                                                commitFieldBlur(
                                                                    item,
                                                                    "minText",
                                                                );
                                                            }
                                                        }}
                                                    />
                                                </span>
                                            </div>

                                            <div
                                                className="emp-cell ac"
                                                style={{
                                                    width: columns[7].width,
                                                    flexGrow: columns[7].flex,
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    className="emp-input mono"
                                                    value={formatPrice(
                                                        item.maxUnitPrice ??
                                                            item.unitPrice,
                                                    )}
                                                    disabled
                                                    tabIndex={-1}
                                                />
                                            </div>

                                            <div
                                                className="emp-cell ac"
                                                style={{
                                                    width: columns[8].width,
                                                    flexGrow: columns[8].flex,
                                                }}
                                            >
                                                <span
                                                    className={`bill-row-tooltip-wrap${
                                                        v?.maxError
                                                            ? " bill-row-tooltip-wrap--invalid"
                                                            : ""
                                                    }`}
                                                    data-tooltip-text={
                                                        v?.maxError || undefined
                                                    }
                                                >
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        className={`emp-input mono${
                                                            v?.maxError
                                                                ? " emp-input--invalid"
                                                                : v?.isMaxChanged
                                                                  ? " emp-input--changed"
                                                                  : ""
                                                        }`}
                                                        value={
                                                            draft?.maxText ??
                                                            formatPrice(
                                                                item.maxUnitPrice ??
                                                                    item.unitPrice,
                                                            )
                                                        }
                                                        onFocus={(e) =>
                                                            e.currentTarget.select()
                                                        }
                                                        onClick={(e) =>
                                                            e.currentTarget.select()
                                                        }
                                                        onMouseUp={(e) =>
                                                            e.preventDefault()
                                                        }
                                                        onChange={(e) =>
                                                            handleDraftFieldChange(
                                                                id,
                                                                "maxText",
                                                                e.target.value,
                                                            )
                                                        }
                                                        onBlur={() =>
                                                            commitFieldBlur(
                                                                item,
                                                                "maxText",
                                                            )
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (
                                                                e.key ===
                                                                "Enter"
                                                            ) {
                                                                e.preventDefault();
                                                                commitFieldBlur(
                                                                    item,
                                                                    "maxText",
                                                                );
                                                            }
                                                        }}
                                                    />
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Footer Count & Status */}
            <div className="table-footer-bar">
                <div className="table-records-count">
                    {displayedItems.length}{" "}
                    {displayedItems.length === 1 ? "item" : "items"} found
                </div>

                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    {modifiedItems.length > 0 && (
                        <span className="emp-modified-badge">
                            {modifiedItems.length}{" "}
                            {modifiedItems.length === 1 ? "item" : "items"}{" "}
                            modified
                        </span>
                    )}
                    {invalidCount > 0 && (
                        <span className="emp-error-badge">
                            {invalidCount} invalid{" "}
                            {invalidCount === 1 ? "value" : "values"} — fix
                            before updating
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

export default EditMultiplePrices;
