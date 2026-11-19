import { AlertCircle, CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { useToastStore, type ToastType } from "../../stores/toastStore";
import "./ToastContainer.css";

const TOAST_TITLES: Record<ToastType, string> = {
    success: "Success",
    warning: "Warning",
    info: "Information",
    error: "Error",
};

function ToastContainer() {
    const toasts = useToastStore((state) => state.toasts);
    const removeToast = useToastStore((state) => state.removeToast);

    if (toasts.length === 0) return null;

    return (
        <div
            className="toast-viewport"
            role="region"
            aria-label="Notifications"
            aria-live="assertive"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`toast-item toast-item--${toast.type}`}
                    role="alert"
                >
                    <span className="toast-icon">
                        {toast.type === "success" ? (
                            <CheckCircle2 size={21} strokeWidth={1.9} />
                        ) : toast.type === "warning" ? (
                            <AlertTriangle size={21} strokeWidth={1.9} />
                        ) : toast.type === "info" ? (
                            <Info size={21} strokeWidth={1.9} />
                        ) : (
                            <AlertCircle size={21} strokeWidth={1.9} />
                        )}
                    </span>

                    <div className="toast-content">
                        <span className="toast-title">
                            {TOAST_TITLES[toast.type]}
                        </span>
                        <span className="toast-message">{toast.message}</span>
                    </div>

                    <button
                        type="button"
                        className="toast-close"
                        aria-label="Dismiss notification"
                        onClick={() => removeToast(toast.id)}
                    >
                        <X size={16} strokeWidth={2.2} />
                    </button>
                </div>
            ))}
        </div>
    );
}

export default ToastContainer;
