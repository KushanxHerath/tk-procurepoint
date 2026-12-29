import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { Check, RotateCcw, Search, X } from "lucide-react";
import {
    TableHeader,
    type Column,
} from "../../../Components/TableHeader/TableHeader";
import ButtonList from "../../../Layouts/ButtonList/ButtonList";
import { useAuthStore } from "../../../stores/authStore";
import { useItemStore } from "../../../stores/itemStore";
import { updateCreditPurchasableItems } from "../../../services/itemService";
import { formatItemCode, formatRowNumber } from "../../../utility/formatting";
import { matchesItemPhoneticQuery } from "../../../utility/sinhalaPhonetics";
import { showErrorToast, showSuccessToast } from "../../../stores/toastStore";
import "./CreditItemsConfig.css";

const COLUMNS: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Code", width: "95px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Type", width: "130px", flex: 0, alignment: "ac" },
    { colName: "Purchase Mode", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Allow Credit", width: "140px", flex: 0, alignment: "ac" },
];

function CreditItemsConfig() {
    const isOwner = useAuthStore((state) => state.user?.role) === "Owner";
    const items = useItemStore((state) => state.items);
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [saving, setSaving] = useState(false);

    const serverCreditIds = useMemo(() => {
        const s = new Set<string>();
        for (const it of items) {
            if (it._id && it.isCreditPurchasable) s.add(it._id);
        }
        return s;
    }, [items]);

    useEffect(() => {
        setSelectedIds(new Set(serverCreditIds));
    }, [serverCreditIds]);

    const isDirty = useMemo(() => {
        if (selectedIds.size !== serverCreditIds.size) return true;
        for (const id of selectedIds) {
            if (!serverCreditIds.has(id)) return true;
        }
        return false;
    }, [selectedIds, serverCreditIds]);

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim();
        if (!q) return items;
        const codeQ = q.replace(/^#/, "").toLowerCase();
        return items.filter((item) => {
            if (formatItemCode(item.code ?? 0).toLowerCase().includes(codeQ)) {
                return true;
            }
            return matchesItemPhoneticQuery(item.name, q);
        });
    }, [items, searchQuery]);

    if (!isOwner) {
        return <Navigate to="/configurations/printing-config" replace />;
    }

    const toggleItem = (id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await updateCreditPurchasableItems(
                Array.from(selectedIds),
            );
            if (res?.data) {
                useItemStore.getState().setItems(res.data);
                localStorage.setItem("items", JSON.stringify(res.data));
            } else {
                await loadItemsToStore(true);
            }
            showSuccessToast(
                res?.message || "Credit-purchasable items saved.",
            );
        } catch (err: unknown) {
            let msg = "Failed to save credit item settings.";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.message || msg;
            }
            showErrorToast(msg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="cic-page">
            <div className="cic-header-banner">
                <div className="cic-header-info">
                    <h3>Credit-Purchasable Items</h3>
                    <p>
                        Tick the items that can be bought on Credit (pay later).
                        Unticked items are strictly Cash-only spot purchases.
                    </p>
                </div>
                <span className="cic-counter-pill mono">
                    {selectedIds.size} of {items.length} items enabled for
                    credit
                </span>
            </div>

            <ButtonList>
                <div className="page-search-wrapper">
                    <span className="page-search-icon">
                        <Search size={16} />
                    </span>
                    <input
                        type="text"
                        className="page-search-input"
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

                <div style={{ flexGrow: 1 }} />

                <button
                    type="button"
                    className="btn bo"
                    disabled={!isDirty || saving}
                    onClick={() => setSelectedIds(new Set(serverCreditIds))}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                    }}
                >
                    <RotateCcw size={15} />
                    <span>Reset</span>
                </button>

                <button
                    type="button"
                    className="btn orng"
                    disabled={!isDirty || saving}
                    onClick={handleSave}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                    }}
                >
                    <Check size={16} />
                    <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={COLUMNS} />
                {filteredItems.length === 0 ? (
                    <div className="table-empty-state">No result found</div>
                ) : (
                    filteredItems.map((item, idx) => {
                        const id = item._id || "";
                        const checked = Boolean(id && selectedIds.has(id));
                        return (
                            <div
                                key={id || idx}
                                className="container-tr"
                                onClick={() => id && toggleItem(id)}
                                style={{ cursor: "pointer" }}
                            >
                                <div
                                    className="row al mono"
                                    style={{ width: "65px", flexGrow: 0 }}
                                >
                                    {formatRowNumber(idx + 1)}
                                </div>
                                <div
                                    className="row al mono"
                                    style={{ width: "95px", flexGrow: 0 }}
                                >
                                    {formatItemCode(item.code ?? 0)}
                                </div>
                                <div
                                    className="row al"
                                    style={{ flexGrow: 1 }}
                                >
                                    {item.name}
                                </div>
                                <div
                                    className="row ac"
                                    style={{ width: "130px", flexGrow: 0 }}
                                >
                                    {item.type}
                                </div>
                                <div
                                    className="row ac"
                                    style={{ width: "150px", flexGrow: 0 }}
                                >
                                    <span
                                        className={`cic-status-pill ${
                                            checked
                                                ? "cic-status-pill--credit"
                                                : "cic-status-pill--cash"
                                        }`}
                                    >
                                        {checked
                                            ? "Cash & Credit"
                                            : "Cash Only"}
                                    </span>
                                </div>
                                <div
                                    className="row ac"
                                    style={{ width: "140px", flexGrow: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <label className="cic-toggle-label">
                                        <input
                                            type="checkbox"
                                            className="cic-checkbox"
                                            checked={checked}
                                            onChange={() => id && toggleItem(id)}
                                        />
                                    </label>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {filteredItems.length}{" "}
                    {filteredItems.length === 1 ? "item" : "items"} shown
                </div>
            </div>
        </div>
    );
}

export default CreditItemsConfig;
