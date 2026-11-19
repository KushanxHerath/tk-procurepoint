import { useToastStore } from "../../../stores/toastStore";

export function showSuccessToast(message: string) {
    useToastStore.getState().addToast(message, "success");
}

export function showInfoToast(message: string) {
    useToastStore.getState().addToast(message, "info");
}
