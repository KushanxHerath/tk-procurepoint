import { AlertCircle, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { useToastStore } from "../../stores/toastStore";
import "./ToastContainer.css";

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
                            <CheckCircle2 size={18} />
                        ) : toast.type === "warning" ? (
                            <AlertTriangle size={18} />
                        ) : (
                            <AlertCircle size={18} />
                        )}
                    </span>
                    <span className="toast-message">{toast.message}</span>
                    <button
                        type="button"
                        className="toast-close"
                        aria-label="Dismiss notification"
                        onClick={() => removeToast(toast.id)}
                    >
                        <X size={15} />
                    </button>
                </div>
            ))}
        </div>
    );
}

export default ToastContainer;
