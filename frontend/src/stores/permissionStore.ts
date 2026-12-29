import { create } from "zustand";
import {
    fetchRolePermissions,
    updateRolePermissionsApi,
} from "../services/configService";
import type {
    PermissionKey,
    RolePermissionMap,
    RolePermissionsConfig,
} from "../types/types";

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsConfig = {
    Cashier: {
        issueCashPurchase: true,
        viewCreditPurchases: true,
        settleCreditPurchase: false,
        markDailyPricesDone: true,
        viewPurchaseHistoryDirect: false,
        useAuthorizedPurchaseHistory: true,
        addItem: false,
        editItemUnitPriceDirect: false,
        editItemLimitsDirect: false,
        editItemName: false,
        deleteItemDirect: false,
        addSupplier: false,
        editSupplier: false,
        deleteSupplier: false,
        viewReports: false,
    },
    Manager: {
        issueCashPurchase: true,
        viewCreditPurchases: true,
        settleCreditPurchase: true,
        markDailyPricesDone: true,
        viewPurchaseHistoryDirect: false,
        useAuthorizedPurchaseHistory: true,
        addItem: false,
        editItemUnitPriceDirect: true,
        editItemLimitsDirect: false,
        editItemName: false,
        deleteItemDirect: false,
        addSupplier: true,
        editSupplier: true,
        deleteSupplier: false,
        viewReports: false,
    },
};

function buildOwnerAllTrue(): RolePermissionMap {
    return {
        issueCashPurchase: true,
        viewCreditPurchases: true,
        settleCreditPurchase: true,
        markDailyPricesDone: true,
        viewPurchaseHistoryDirect: true,
        useAuthorizedPurchaseHistory: true,
        addItem: true,
        editItemUnitPriceDirect: true,
        editItemLimitsDirect: true,
        editItemName: true,
        deleteItemDirect: true,
        addSupplier: true,
        editSupplier: true,
        deleteSupplier: true,
        viewReports: true,
    };
}

function getFallbackForRole(role?: string | null): RolePermissionMap {
    if (role === "Owner") return buildOwnerAllTrue();
    if (role === "Manager") return { ...DEFAULT_ROLE_PERMISSIONS.Manager };
    return { ...DEFAULT_ROLE_PERMISSIONS.Cashier };
}

function getStoredUserRole(): string | null {
    try {
        const raw = localStorage.getItem("user");
        if (!raw) return null;
        return (JSON.parse(raw) as { role?: string })?.role ?? null;
    } catch {
        return null;
    }
}

interface PermissionState {
    effectivePermissions: RolePermissionMap;
    allRolePermissions: RolePermissionsConfig | null;
    loaded: boolean;
    loading: boolean;
    currentRole: string | null;

    loadPermissions: (force?: boolean) => Promise<void>;
    saveRolePermissions: (roles: RolePermissionsConfig) => Promise<void>;
    syncRoleFallback: (role?: string | null) => void;
    resetPermissions: () => void;
    can: (key: PermissionKey) => boolean;
}

const initialRole = getStoredUserRole();

export const usePermissionStore = create<PermissionState>((set, get) => ({
    effectivePermissions: getFallbackForRole(initialRole),
    allRolePermissions: null,
    loaded: false,
    loading: false,
    currentRole: initialRole,

    syncRoleFallback: (role) => {
        if (get().currentRole === role && get().loaded) return;
        set({
            currentRole: role ?? null,
            effectivePermissions: getFallbackForRole(role),
            loaded: false,
        });
    },

    loadPermissions: async (force = false) => {
        const { loading, loaded } = get();
        if (loading) return;
        if (loaded && !force) return;

        set({ loading: true });
        try {
            const res = await fetchRolePermissions();
            if (res?.data?.effectivePermissions) {
                set({
                    currentRole: res.data.role,
                    effectivePermissions: res.data.effectivePermissions,
                    allRolePermissions: res.data.roles ?? null,
                    loaded: true,
                    loading: false,
                });
                return;
            }
            set({ loading: false });
        } catch {
            set({
                effectivePermissions: getFallbackForRole(getStoredUserRole()),
                loading: false,
            });
        }
    },

    saveRolePermissions: async (roles) => {
        const res = await updateRolePermissionsApi(roles);
        if (res?.data) {
            set({
                currentRole: res.data.role,
                effectivePermissions: res.data.effectivePermissions,
                allRolePermissions: res.data.roles ?? roles,
                loaded: true,
            });
        }
    },

    resetPermissions: () => {
        set({
            effectivePermissions: getFallbackForRole(null),
            allRolePermissions: null,
            loaded: false,
            loading: false,
            currentRole: null,
        });
    },

    can: (key) => {
        if (get().currentRole === "Owner") return true;
        return Boolean(get().effectivePermissions?.[key]);
    },
}));
