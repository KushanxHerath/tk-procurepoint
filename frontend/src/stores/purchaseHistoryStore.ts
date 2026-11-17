import { create } from "zustand";
import axios from "axios";
import {
    ALL_TIME,
    formatISODate,
    type DateRangeValue,
} from "../Components/DateRangePicker/DateRangePicker";
import type { BillResponse, BillSortOption } from "../types/billTypes";
import { getMultipleBillsPaginated } from "../services/billService";

export type FetchStatus = "idle" | "loading" | "success" | "error";

export const RECORDS_PER_PAGE = 25;

export function areDateRangesEqual(
    a: DateRangeValue,
    b: DateRangeValue,
): boolean {
    if (a.type !== b.type) return false;
    if (a.type === "all") return true;

    const aStart = a.start ? formatISODate(a.start) : null;
    const bStart = b.start ? formatISODate(b.start) : null;
    const aEnd = a.end ? formatISODate(a.end) : null;
    const bEnd = b.end ? formatISODate(b.end) : null;

    return aStart === bStart && aEnd === bEnd;
}

function cloneDateRange(range: DateRangeValue): DateRangeValue {
    if (range.type === "all") {
        return { ...ALL_TIME };
    }
    return {
        type: range.type,
        start: range.start ? new Date(range.start) : null,
        end: range.end ? new Date(range.end) : null,
    };
}

interface PurchaseHistoryState {
    // Draft filters (modified by filter UI before clicking "Apply Filters")
    draftSupplierId: string;
    draftDateRange: DateRangeValue;

    // Applied filters (used when fetching data)
    appliedSupplierId: string;
    appliedDateRange: DateRangeValue;

    // Sorting & pagination
    sort: BillSortOption;
    page: number;
    limit: number;

    // Data & status
    bills: BillResponse[];
    totalCount: number;
    status: FetchStatus;
    error: string | null;
    hasInitialized: boolean;

    // Actions
    setDraftSupplierId: (supplierId: string) => void;
    setDraftDateRange: (dateRange: DateRangeValue) => void;
    applyFilters: () => Promise<void>;
    setSort: (sort: BillSortOption) => Promise<void>;
    setPage: (page: number) => Promise<void>;
    fetchBills: (forceRefresh?: boolean) => Promise<void>;
}

export const usePurchaseHistoryStore = create<PurchaseHistoryState>(
    (set, get) => ({
        draftSupplierId: "",
        draftDateRange: { ...ALL_TIME },

        appliedSupplierId: "",
        appliedDateRange: { ...ALL_TIME },

        sort: "date_desc",
        page: 1,
        limit: RECORDS_PER_PAGE,

        bills: [],
        totalCount: 0,
        status: "idle",
        error: null,
        hasInitialized: false,

        setDraftSupplierId: (supplierId) => {
            set({ draftSupplierId: supplierId });
        },

        setDraftDateRange: (dateRange) => {
            set({ draftDateRange: cloneDateRange(dateRange) });
        },

        applyFilters: async () => {
            const { status, draftSupplierId, draftDateRange } = get();
            if (status === "loading") return;

            set({
                appliedSupplierId: draftSupplierId,
                appliedDateRange: cloneDateRange(draftDateRange),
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

                const response = await getMultipleBillsPaginated({
                    page,
                    limit,
                    supplierId: appliedSupplierId || undefined,
                    from,
                    to,
                    sort,
                });

                set({
                    bills: response.data ?? [],
                    totalCount: response.count ?? 0,
                    status: "success",
                    error: null,
                    hasInitialized: true,
                });
            } catch (err: unknown) {
                let message = "Failed to fetch purchase records.";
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
