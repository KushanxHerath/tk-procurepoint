import { create } from "zustand";
import axios from "axios";
import {
    ALL_TIME,
    formatISODate,
    type DateRangeValue,
} from "../Components/DateRangePicker/DateRangePicker";
import type { BillResponse, BillSortOption } from "../types/billTypes";
import { getCreditBillsPaginated } from "../services/creditBillService";
import {
    areDateRangesEqual,
    RECORDS_PER_PAGE,
    type FetchStatus,
} from "./purchaseHistoryStore";

function cloneDateRange(range: DateRangeValue): DateRangeValue {
    if (range.type === "all") return { ...ALL_TIME };
    return {
        type: range.type,
        start: range.start ? new Date(range.start) : null,
        end: range.end ? new Date(range.end) : null,
    };
}

export function areIdArraysEqual(a: string[], b: string[]): boolean {
    if (a.length !== b.length) return false;
    const setA = new Set(a);
    return b.every((id) => setA.has(id));
}

export { areDateRangesEqual };

interface CreditPurchasesState {
    draftSupplierId: string;
    draftDateRange: DateRangeValue;
    draftItemIds: string[];

    appliedSupplierId: string;
    appliedDateRange: DateRangeValue;
    appliedItemIds: string[];

    sort: BillSortOption;
    page: number;
    limit: number;

    bills: BillResponse[];
    totalCount: number;
    status: FetchStatus;
    error: string | null;
    hasInitialized: boolean;

    setDraftSupplierId: (supplierId: string) => void;
    setDraftDateRange: (dateRange: DateRangeValue) => void;
    addDraftItemId: (itemId: string) => void;
    removeDraftItemId: (itemId: string) => void;
    applyFilters: () => Promise<void>;
    setSort: (sort: BillSortOption) => Promise<void>;
    setPage: (page: number) => Promise<void>;
    fetchBills: (forceRefresh?: boolean) => Promise<void>;
}

export const useCreditPurchasesStore = create<CreditPurchasesState>(
    (set, get) => ({
        draftSupplierId: "",
        draftDateRange: { ...ALL_TIME },
        draftItemIds: [],

        appliedSupplierId: "",
        appliedDateRange: { ...ALL_TIME },
        appliedItemIds: [],

        sort: "date_desc",
        page: 1,
        limit: RECORDS_PER_PAGE,

        bills: [],
        totalCount: 0,
        status: "idle",
        error: null,
        hasInitialized: false,

        setDraftSupplierId: (supplierId) => set({ draftSupplierId: supplierId }),
        setDraftDateRange: (dateRange) =>
            set({ draftDateRange: cloneDateRange(dateRange) }),
        addDraftItemId: (itemId) => {
            const current = get().draftItemIds;
            if (!itemId || current.includes(itemId)) return;
            set({ draftItemIds: [...current, itemId] });
        },
        removeDraftItemId: (itemId) => {
            set({
                draftItemIds: get().draftItemIds.filter((id) => id !== itemId),
            });
        },

        applyFilters: async () => {
            const { status, draftSupplierId, draftDateRange, draftItemIds } =
                get();
            if (status === "loading") return;

            set({
                appliedSupplierId: draftSupplierId,
                appliedDateRange: cloneDateRange(draftDateRange),
                appliedItemIds: [...draftItemIds],
                page: 1,
            });

            await get().fetchBills(true);
        },

        setSort: async (sort) => {
            const { status, sort: currentSort } = get();
            if (status === "loading" || sort === currentSort) return;
            set({ sort });
            await get().fetchBills(true);
        },

        setPage: async (page) => {
            const { status, page: currentPage } = get();
            if (status === "loading" || page === currentPage || page < 1) return;
            set({ page });
            await get().fetchBills(true);
        },

        fetchBills: async (forceRefresh = false) => {
            const {
                status,
                hasInitialized,
                page,
                limit,
                appliedSupplierId,
                appliedDateRange,
                appliedItemIds,
                sort,
            } = get();

            if (status === "loading") return;
            if (hasInitialized && !forceRefresh) return;

            set({ status: "loading", error: null });

            try {
                const from =
                    appliedDateRange.type !== "all" && appliedDateRange.start
                        ? formatISODate(appliedDateRange.start)
                        : undefined;
                const to =
                    appliedDateRange.type !== "all" && appliedDateRange.end
                        ? formatISODate(appliedDateRange.end)
                        : undefined;

                const response = await getCreditBillsPaginated({
                    page,
                    limit,
                    supplierId: appliedSupplierId || undefined,
                    from,
                    to,
                    sort,
                    itemIds: appliedItemIds,
                });

                set({
                    bills: response.data ?? [],
                    totalCount: response.count ?? 0,
                    status: "success",
                    error: null,
                    hasInitialized: true,
                });
            } catch (err: unknown) {
                let message = "Failed to fetch credit purchases.";
                if (axios.isAxiosError(err)) {
                    message =
                        err.response?.data?.message || err.message || message;
                } else if (err instanceof Error) {
                    message = err.message;
                }

                set({
                    status: "error",
                    error: message,
                    hasInitialized: true,
                });
            }
        },
    }),
);
