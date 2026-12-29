import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import {
    BarChart3,
    Check,
    CreditCard,
    FileClock,
    Lock,
    Package,
    ReceiptText,
    RotateCcw,
    Search,
    ShieldAlert,
    Undo2,
    Users,
    X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import {
    DEFAULT_ROLE_PERMISSIONS,
    usePermissionStore,
} from "../../../stores/permissionStore";
import type {
    PermissionKey,
    RolePermissionsConfig as PermissionsMatrix,
} from "../../../types/types";
import { showErrorToast, showSuccessToast } from "../../../stores/toastStore";
import "./RolePermissionsConfig.css";

type FallbackTone = "auth" | "block" | "owner";

interface ConfigurablePermissionItem {
    kind: "configurable";
    key: PermissionKey;
    label: string;
    scope: string;
    description: string;
    whenUnchecked: string;
    fallbackTone: FallbackTone;
}

interface LockedOwnerPermissionItem {
    kind: "owner_locked";
    id: string;
    label: string;
    scope: string;
    description: string;
    whenUnchecked: string;
    fallbackTone: FallbackTone;
}

type PermissionRowItem =
    | ConfigurablePermissionItem
    | LockedOwnerPermissionItem;

interface PermissionGroup {
    title: string;
    icon: LucideIcon;
    isLockedGroup?: boolean;
    items: PermissionRowItem[];
}

const ALL_CONFIGURABLE_KEYS: PermissionKey[] = [
    "issueCashPurchase",
    "markDailyPricesDone",
    "settleCreditPurchase",
    "viewCreditPurchases",
    "viewPurchaseHistoryDirect",
    "useAuthorizedPurchaseHistory",
    "addItem",
    "editItemUnitPriceDirect",
    "editItemLimitsDirect",
    "editItemName",
    "deleteItemDirect",
    "addSupplier",
    "editSupplier",
    "deleteSupplier",
    "viewReports",
];

const PERMISSION_GROUPS: PermissionGroup[] = [
    {
        title: "Point of Billing (POB) & Daily Operations",
        icon: ReceiptText,
        items: [
            {
                kind: "configurable",
                key: "issueCashPurchase",
                label: "Issue Cash Purchases",
                scope: "POB",
                description:
                    "Create, pay, and print spot Cash purchase invoices on the POB screen.",
                whenUnchecked: "Strict Block",
                fallbackTone: "block",
            },
            {
                kind: "configurable",
                key: "markDailyPricesDone",
                label: "Dismiss Daily Price Reminder (\"Already\")",
                scope: "POB Banner",
                description:
                    "Mark the morning unit price reminder banner as already updated for all staff today.",
                whenUnchecked: "Strict Block",
                fallbackTone: "block",
            },
        ],
    },
    {
        title: "Credit Purchases",
        icon: CreditCard,
        items: [
            {
                kind: "configurable",
                key: "settleCreditPurchase",
                label: "Settle Credit Purchases",
                scope: "Credit Purchases & View Bill",
                description:
                    "Settle unpaid credit purchase(s) directly from Credit Purchases or View Bill by confirming own password.",
                whenUnchecked: "Manager / Owner Auth",
                fallbackTone: "auth",
            },
            {
                kind: "configurable",
                key: "viewCreditPurchases",
                label: "View Credit Purchase Page / Fetch Credit Purchases",
                scope: "Credit Purchases",
                description:
                    "Access the Credit Purchases page and fetch unpaid credit purchases from the backend.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
        ],
    },
    {
        title: "Purchase History & Paid Invoices",
        icon: FileClock,
        items: [
            {
                kind: "configurable",
                key: "viewPurchaseHistoryDirect",
                label: "View Purchase History Directly",
                scope: "Purchase History",
                description:
                    "Browse paid purchase records and settled invoices directly without Owner credentials.",
                whenUnchecked: "Owner Auth Required",
                fallbackTone: "auth",
            },
            {
                kind: "configurable",
                key: "useAuthorizedPurchaseHistory",
                label: "Use \"Authorized View\" on Purchase History",
                scope: "Purchase History",
                description:
                    "Allow unlocking Purchase History temporarily for the current session using Owner credentials.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
        ],
    },
    {
        title: "Items Catalog & Unit Price Management",
        icon: Package,
        items: [
            {
                kind: "configurable",
                key: "addItem",
                label: "Add New Item to Catalog",
                scope: "Items",
                description:
                    "Display \"+ Add Item\" and allow creating new procurement catalog items.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
            {
                kind: "configurable",
                key: "editItemUnitPriceDirect",
                label: "Edit Default Unit Prices Directly (Single & Bulk)",
                scope: "Items & Bulk Prices",
                description:
                    "Update default unit prices in Edit Item and Edit Multiple Unit Prices without higher-role login.",
                whenUnchecked: "Manager / Owner Auth",
                fallbackTone: "auth",
            },
            {
                kind: "configurable",
                key: "editItemLimitsDirect",
                label: "Edit Min / Max Price Limits Directly",
                scope: "Items & Bulk Prices",
                description:
                    "Modify Min and Max allowed unit price limits directly in single and bulk price editors.",
                whenUnchecked: "Owner Auth (8-Click)",
                fallbackTone: "auth",
            },
            {
                kind: "configurable",
                key: "editItemName",
                label: "Rename Existing Item",
                scope: "Items",
                description:
                    "Enable the Item Name field inside Edit Item modal to rename catalog items.",
                whenUnchecked: "Field Disabled",
                fallbackTone: "block",
            },
            {
                kind: "configurable",
                key: "deleteItemDirect",
                label: "Delete Catalog Item Directly",
                scope: "Items",
                description:
                    "Delete an item from the catalog by confirming own password.",
                whenUnchecked: "Owner Auth Required",
                fallbackTone: "auth",
            },
        ],
    },
    {
        title: "Supplier Directory Management",
        icon: Users,
        items: [
            {
                kind: "configurable",
                key: "addSupplier",
                label: "Add New Supplier",
                scope: "Suppliers",
                description:
                    "Display \"+ Add Supplier\" and register new supplier profiles.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
            {
                kind: "configurable",
                key: "editSupplier",
                label: "Edit Supplier Details",
                scope: "Suppliers",
                description:
                    "Update existing supplier names and formatted contact numbers.",
                whenUnchecked: "Strict Block",
                fallbackTone: "block",
            },
            {
                kind: "configurable",
                key: "deleteSupplier",
                label: "Delete Supplier",
                scope: "Suppliers",
                description:
                    "Permanently remove supplier records from the directory.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
        ],
    },
    {
        title: "Analytics & Executive Reports",
        icon: BarChart3,
        items: [
            {
                kind: "configurable",
                key: "viewReports",
                label: "View Procurement Reports & Export CSV / PDF",
                scope: "Reports",
                description:
                    "Access the Reports dashboard, spend KPIs, supplier rankings, price variance charts, and exports.",
                whenUnchecked: "Hidden & Restricted",
                fallbackTone: "block",
            },
        ],
    },
    {
        title: "System Administration & Security (Permanent Owner-Only)",
        icon: ShieldAlert,
        isLockedGroup: true,
        items: [
            {
                kind: "owner_locked",
                id: "locked_credit_items",
                label: "Configure Credit-Purchasable Items",
                scope: "Configurations",
                description:
                    "Select which catalog items are eligible to be purchased on credit.",
                whenUnchecked: "Permanent Owner-Only",
                fallbackTone: "owner",
            },
            {
                kind: "owner_locked",
                id: "locked_role_permissions",
                label: "Manage Role Permissions Matrix",
                scope: "Configurations",
                description:
                    "Modify role-based access rules for Cashiers and Managers across the system.",
                whenUnchecked: "Permanent Owner-Only",
                fallbackTone: "owner",
            },
            {
                kind: "owner_locked",
                id: "locked_manage_admins",
                label: "Manage Staff & Admin Accounts",
                scope: "Configurations",
                description:
                    "Create, view, edit, and remove Cashier, Manager, and Owner user accounts.",
                whenUnchecked: "Permanent Owner-Only",
                fallbackTone: "owner",
            },
        ],
    },
];

function cloneMatrix(matrix: PermissionsMatrix): PermissionsMatrix {
    const cashier = { ...DEFAULT_ROLE_PERMISSIONS.Cashier };
    const manager = { ...DEFAULT_ROLE_PERMISSIONS.Manager };

    for (const key of ALL_CONFIGURABLE_KEYS) {
        if (typeof matrix?.Cashier?.[key] === "boolean") {
            cashier[key] = matrix.Cashier[key];
        }
        if (typeof matrix?.Manager?.[key] === "boolean") {
            manager[key] = matrix.Manager[key];
        }
    }

    return {
        Cashier: cashier,
        Manager: manager,
    };
}

function areMatricesEqual(a: PermissionsMatrix, b: PermissionsMatrix): boolean {
    for (const key of ALL_CONFIGURABLE_KEYS) {
        if (Boolean(a?.Cashier?.[key]) !== Boolean(b?.Cashier?.[key])) {
            return false;
        }
        if (Boolean(a?.Manager?.[key]) !== Boolean(b?.Manager?.[key])) {
            return false;
        }
    }
    return true;
}

function padTwoDigits(n: number): string {
    return String(n).padStart(2, "0");
}

function RolePermissionsConfig() {
    const isOwner = useAuthStore((state) => state.user?.role) === "Owner";
    const allRolePermissions = usePermissionStore(
        (state) => state.allRolePermissions,
    );
    const loadPermissions = usePermissionStore((s) => s.loadPermissions);
    const saveRolePermissions = usePermissionStore((s) => s.saveRolePermissions);

    const [draft, setDraft] = useState<PermissionsMatrix>(() =>
        cloneMatrix(allRolePermissions ?? DEFAULT_ROLE_PERMISSIONS),
    );
    const [saving, setSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        loadPermissions(true);
    }, [loadPermissions]);

    useEffect(() => {
        if (allRolePermissions) {
            setDraft(cloneMatrix(allRolePermissions));
        }
    }, [allRolePermissions]);

    const baseline = useMemo(
        () => cloneMatrix(allRolePermissions ?? DEFAULT_ROLE_PERMISSIONS),
        [allRolePermissions],
    );

    const isDirty = useMemo(
        () => !areMatricesEqual(draft, baseline),
        [draft, baseline],
    );

    const isAtDefaults = useMemo(
        () => areMatricesEqual(draft, DEFAULT_ROLE_PERMISSIONS),
        [draft],
    );

    const roleCounts = useMemo(() => {
        let cashierEnabled = 0;
        let managerEnabled = 0;
        for (const key of ALL_CONFIGURABLE_KEYS) {
            if (draft.Cashier[key]) cashierEnabled += 1;
            if (draft.Manager[key]) managerEnabled += 1;
        }
        return {
            cashierEnabled,
            managerEnabled,
            configurableTotal: ALL_CONFIGURABLE_KEYS.length,
            totalTasks: ALL_CONFIGURABLE_KEYS.length + 3,
        };
    }, [draft]);

    const filteredGroupsWithNumbers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        let runningIndex = 0;

        return PERMISSION_GROUPS.map((group) => {
            const itemsWithNo = group.items
                .map((item) => {
                    runningIndex += 1;
                    return {
                        item,
                        rowNo: runningIndex,
                    };
                })
                .filter(({ item }) => {
                    if (!q) return true;
                    return (
                        item.label.toLowerCase().includes(q) ||
                        item.description.toLowerCase().includes(q) ||
                        item.scope.toLowerCase().includes(q) ||
                        item.whenUnchecked.toLowerCase().includes(q) ||
                        group.title.toLowerCase().includes(q)
                    );
                });

            return {
                ...group,
                visibleItems: itemsWithNo,
            };
        }).filter((g) => g.visibleItems.length > 0);
    }, [searchQuery]);

    const visibleTaskCount = useMemo(
        () =>
            filteredGroupsWithNumbers.reduce(
                (acc, g) => acc + g.visibleItems.length,
                0,
            ),
        [filteredGroupsWithNumbers],
    );

    if (!isOwner) {
        return <Navigate to="/configurations/printing-config" replace />;
    }

    const handleToggle = (role: "Cashier" | "Manager", key: PermissionKey) => {
        setDraft((prev) => ({
            ...prev,
            [role]: {
                ...prev[role],
                [key]: !prev[role][key],
            },
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await saveRolePermissions(draft);
            showSuccessToast("Role permissions updated successfully.");
        } catch (err: unknown) {
            let msg = "Failed to save role permissions.";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.message || msg;
            }
            showErrorToast(msg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="rpc-page">
            <div className="rpc-header">
                <div className="rpc-header-info">
                    <div className="rpc-title-row">
                        <h3>Role Permissions Matrix</h3>
                        {isDirty && (
                            <span className="rpc-dirty-pill">
                                Unsaved changes
                            </span>
                        )}
                    </div>
                    <p>
                        Control which tasks Cashiers and Managers can perform
                        directly vs. via higher-role credential authorization.
                        Owner permissions remain permanently enabled.
                    </p>
                </div>

                <div className="rpc-actions">
                    {isDirty && (
                        <button
                            type="button"
                            className="btn bo rpc-btn-inline"
                            disabled={saving}
                            onClick={() => setDraft(cloneMatrix(baseline))}
                            title="Revert unsaved edits back to currently saved permissions"
                        >
                            <Undo2 size={15} />
                            <span>Discard</span>
                        </button>
                    )}

                    <button
                        type="button"
                        className="btn bo rpc-btn-inline"
                        disabled={saving || isAtDefaults}
                        onClick={() =>
                            setDraft(cloneMatrix(DEFAULT_ROLE_PERMISSIONS))
                        }
                        title="Restore recommended default permissions (click Save Permissions to apply)"
                    >
                        <RotateCcw size={15} />
                        <span>Reset to Defaults</span>
                    </button>

                    <button
                        type="button"
                        className="btn orng rpc-btn-inline"
                        disabled={!isDirty || saving}
                        onClick={handleSave}
                    >
                        <Check size={16} />
                        <span>{saving ? "Saving..." : "Save Permissions"}</span>
                    </button>
                </div>
            </div>

            <div className="rpc-toolbar">
                <div className="page-search-wrapper">
                    <span className="page-search-icon">
                        <Search size={15} />
                    </span>
                    <input
                        type="text"
                        className="page-search-input"
                        placeholder="Search tasks, modules, or rules..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Search role permissions"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="page-search-clear"
                            onClick={() => setSearchQuery("")}
                            aria-label="Clear search"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div className="rpc-role-stats">
                    <span className="rpc-stat-chip">
                        <span>Cashier Direct:</span>
                        <span className="rpc-stat-count mono">
                            {padTwoDigits(roleCounts.cashierEnabled)}/
                            {padTwoDigits(roleCounts.configurableTotal)}
                        </span>
                    </span>
                    <span className="rpc-stat-chip">
                        <span>Manager Direct:</span>
                        <span className="rpc-stat-count mono">
                            {padTwoDigits(roleCounts.managerEnabled)}/
                            {padTwoDigits(roleCounts.configurableTotal)}
                        </span>
                    </span>
                    <span className="rpc-stat-chip rpc-stat-chip--owner">
                        <span>Owner:</span>
                        <span className="rpc-stat-count mono">
                            {padTwoDigits(roleCounts.totalTasks)}/
                            {padTwoDigits(roleCounts.totalTasks)}
                        </span>
                    </span>
                </div>
            </div>

            <div className="rpc-scroll-body">
                {filteredGroupsWithNumbers.length === 0 ? (
                    <div className="rpc-empty">
                        No authorization tasks match &ldquo;{searchQuery}
                        &rdquo;.
                    </div>
                ) : (
                    filteredGroupsWithNumbers.map((group) => {
                        const GroupIcon = group.icon;
                        return (
                            <div
                                key={group.title}
                                className={`rpc-group-card${
                                    group.isLockedGroup
                                        ? " rpc-group-card--locked"
                                        : ""
                                }`}
                            >
                                <div className="rpc-group-title">
                                    <div className="rpc-group-title-left">
                                        <span className="rpc-group-title-icon">
                                            <GroupIcon size={16} />
                                        </span>
                                        <span>{group.title}</span>
                                    </div>
                                    <span className="rpc-group-count mono">
                                        {padTwoDigits(
                                            group.visibleItems.length,
                                        )}{" "}
                                        {group.visibleItems.length === 1
                                            ? "task"
                                            : "tasks"}
                                    </span>
                                </div>

                                <table className="rpc-table">
                                    <thead>
                                        <tr>
                                            <th className="col-no">No.</th>
                                            <th>Authorization Task</th>
                                            <th className="col-fallback">
                                                When Unchecked
                                            </th>
                                            <th className="center">Cashier</th>
                                            <th className="center">Manager</th>
                                            <th className="center">Owner</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {group.visibleItems.map(
                                            ({ item, rowNo }) => {
                                                const rowKey =
                                                    item.kind === "configurable"
                                                        ? item.key
                                                        : item.id;

                                                return (
                                                    <tr key={rowKey}>
                                                        <td className="col-no mono">
                                                            <span className="rpc-no-badge">
                                                                {padTwoDigits(
                                                                    rowNo,
                                                                )}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="rpc-perm-top">
                                                                <span className="rpc-perm-name">
                                                                    {item.label}
                                                                </span>
                                                                <span className="rpc-perm-scope">
                                                                    {item.scope}
                                                                </span>
                                                            </div>
                                                            <div className="rpc-perm-desc">
                                                                {
                                                                    item.description
                                                                }
                                                            </div>
                                                        </td>
                                                        <td className="col-fallback">
                                                            <span
                                                                className={`rpc-fallback-pill rpc-fallback-pill--${item.fallbackTone}`}
                                                            >
                                                                {
                                                                    item.whenUnchecked
                                                                }
                                                            </span>
                                                        </td>
                                                        <td className="center">
                                                            {item.kind ===
                                                            "configurable" ? (
                                                                <label
                                                                    className="rpc-checkbox-wrap"
                                                                    title={`Toggle "${item.label}" for Cashier`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        className="rpc-checkbox"
                                                                        aria-label={`${item.label} for Cashier`}
                                                                        checked={Boolean(
                                                                            draft
                                                                                .Cashier[
                                                                                item
                                                                                    .key
                                                                            ],
                                                                        )}
                                                                        onChange={() =>
                                                                            handleToggle(
                                                                                "Cashier",
                                                                                item.key,
                                                                            )
                                                                        }
                                                                    />
                                                                </label>
                                                            ) : (
                                                                <span
                                                                    className="rpc-denied-lock"
                                                                    title="Permanently restricted for Cashier"
                                                                >
                                                                    <Lock
                                                                        size={
                                                                            13
                                                                        }
                                                                    />
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="center">
                                                            {item.kind ===
                                                            "configurable" ? (
                                                                <label
                                                                    className="rpc-checkbox-wrap"
                                                                    title={`Toggle "${item.label}" for Manager`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        className="rpc-checkbox"
                                                                        aria-label={`${item.label} for Manager`}
                                                                        checked={Boolean(
                                                                            draft
                                                                                .Manager[
                                                                                item
                                                                                    .key
                                                                            ],
                                                                        )}
                                                                        onChange={() =>
                                                                            handleToggle(
                                                                                "Manager",
                                                                                item.key,
                                                                            )
                                                                        }
                                                                    />
                                                                </label>
                                                            ) : (
                                                                <span
                                                                    className="rpc-denied-lock"
                                                                    title="Permanently restricted for Manager"
                                                                >
                                                                    <Lock
                                                                        size={
                                                                            13
                                                                        }
                                                                    />
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="center">
                                                            <span
                                                                className="rpc-owner-lock"
                                                                title="Owner always has full access"
                                                            >
                                                                <Lock
                                                                    size={13}
                                                                />
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            },
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="rpc-footer">
                <span className="table-records-count">
                    <span className="mono">
                        {padTwoDigits(visibleTaskCount)}
                    </span>{" "}
                    role-authorized{" "}
                    {visibleTaskCount === 1 ? "task" : "tasks"} found
                </span>
                <span className="rpc-footer-note">
                    Universal staff features (View Catalog/Suppliers, Draft
                    Bills, Printing Setup, Documentation, Own Profile) are
                    available to all logged-in roles.
                </span>
            </div>
        </div>
    );
}

export default RolePermissionsConfig;
