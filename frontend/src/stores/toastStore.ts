import { create } from "zustand";

export type ToastType = "error" | "success" | "warning" | "info";

export interface ToastItem {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastState {
    toasts: ToastItem[];
    addToast: (message: string, type?: ToastType, durationMs?: number) => void;
    removeToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
    toasts: [],

    addToast: (message, type = "error", durationMs = 4000) => {
        const id = crypto.randomUUID();

        set((state) => ({
            toasts: [...state.toasts, { id, message, type }],
        }));

        if (durationMs > 0) {
            setTimeout(() => {
                set((state) => ({
                    toasts: state.toasts.filter((t) => t.id !== id),
                }));
            }, durationMs);
        }
    },

    removeToast: (id) => {
        set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
        }));
    },
}));

export function showErrorToast(message: string) {
    useToastStore.getState().addToast(message, "error");
}

export function showSuccessToast(message: string) {
    useToastStore.getState().addToast(message, "success");
}
