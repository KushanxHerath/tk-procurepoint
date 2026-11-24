import { create } from "zustand";
import {
    getDailyPriceStatus,
    markDailyPricesDone,
} from "../services/itemService";

/**
 * Returns today's date as YYYY-MM-DD using the local computer clock
 * (so changing the system date allows testing the daily reminder).
 */
export function getComputerTodayDateStr(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getDismissKey(dateStr: string): string {
    return `tk_daily_price_notice_dismissed_${dateStr}`;
}

interface DailyPriceState {
    checkedDate: string | null;
    isDoneForToday: boolean;
    hasLoaded: boolean;
    isDismissedForSession: boolean;
    isChecking: boolean;

    checkTodayStatus: () => Promise<void>;
    markAlreadyDone: () => Promise<void>;
    markUpdatedLocally: (dateStr?: string) => void;
    dismissForSession: () => void;
}

export const useDailyPriceStore = create<DailyPriceState>((set) => ({
    checkedDate: null,
    isDoneForToday: true,
    hasLoaded: false,
    isDismissedForSession: false,
    isChecking: false,

    checkTodayStatus: async () => {
        const today = getComputerTodayDateStr();
        const dismissed = sessionStorage.getItem(getDismissKey(today)) === "1";

        set({ isChecking: true, isDismissedForSession: dismissed });

        try {
            const res = await getDailyPriceStatus(today);
            set({
                checkedDate: today,
                isDoneForToday: Boolean(res?.data?.isDone),
                hasLoaded: true,
                isDismissedForSession: dismissed,
                isChecking: false,
            });
        } catch {
            // Do not block POB if network check fails
            set({
                checkedDate: today,
                hasLoaded: true,
                isChecking: false,
            });
        }
    },

    markAlreadyDone: async () => {
        const today = getComputerTodayDateStr();
        await markDailyPricesDone(today);
        set({
            checkedDate: today,
            isDoneForToday: true,
            hasLoaded: true,
        });
    },

    markUpdatedLocally: (dateStr) => {
        const today = dateStr || getComputerTodayDateStr();
        set({
            checkedDate: today,
            isDoneForToday: true,
            hasLoaded: true,
        });
    },

    dismissForSession: () => {
        const today = getComputerTodayDateStr();
        sessionStorage.setItem(getDismissKey(today), "1");
        set({ isDismissedForSession: true });
    },
}));
