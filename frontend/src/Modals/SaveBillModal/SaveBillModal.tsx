import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check } from "lucide-react";
import "./SaveBillModal.css";

export type SaveBillModalStatus =
    | "loading"
    | "success"
    | "validation-error"
    | "api-error";

interface SaveBillModalProps {
    status: SaveBillModalStatus;
    errors: string[];
    onClose: () => void;
    onSuccessComplete: () => void;
}

function SaveBillModal({
    status,
    errors,
    onClose,
    onSuccessComplete,
}: SaveBillModalProps) {
    useEffect(() => {
        if (status === "success") {
            const timer = setTimeout(() => {
                onSuccessComplete();
            }, 1600);
            return () => clearTimeout(timer);
        }

        if (status === "validation-error") {
            const timer = setTimeout(() => {
                onClose();
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [status, onClose, onSuccessComplete]);

    return createPortal(
        <div
            className="save-bill-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sbm-dialog-title"
            onClick={(e) => e.stopPropagation()}
        >
            <div className={`save-bill-modal save-bill-modal--${status}`}>
                <div className="sbm-header">
                    <div className="sbm-status-visual">
                        {status === "loading" && (
                            <div
                                className="sbm-green-spinner"
                                aria-label="Saving invoice"
                            />
                        )}
                        {status === "success" && (
                            <div className="sbm-success-tick">
                                <Check size={28} strokeWidth={3} />
                            </div>
                        )}
                        {(status === "validation-error" ||
                            status === "api-error") && (
                            <div className="sbm-error-icon">
                                <AlertCircle size={28} strokeWidth={2.3} />
                            </div>
                        )}
                    </div>

                    <h3 id="sbm-dialog-title" className="sbm-title">
                        {status === "loading"
                            ? "Saving Invoice..."
                            : status === "success"
                              ? "Invoice Saved Successfully!"
                              : "Cannot Save Invoice"}
                    </h3>
                </div>

                <div className="sbm-body">
                    {status === "loading" && (
                        <p className="sbm-subtitle">
                            Please wait while your purchase invoice is being
                            recorded...
                        </p>
                    )}

                    {status === "success" && (
                        <p className="sbm-subtitle">
                            The purchase record has been saved and is ready for
                            printing.
                        </p>
                    )}

                    {(status === "validation-error" ||
                        status === "api-error") && (
                        <div className="sbm-error-list" role="alert">
                            {errors.map((err, idx) => (
                                <p key={idx} className="sbm-error-item">
                                    &#8226; {err}
                                </p>
                            ))}
                        </div>
                    )}

                    {status === "api-error" && (
                        <div className="sbm-actions">
                            <button
                                type="button"
                                className="btn danger"
                                onClick={onClose}
                            >
                                Close
                            </button>
                        </div>
                    )}
                </div>

                {status === "success" && (
                    <div className="sbm-progress-track">
                        <div className="sbm-progress-fill--green" />
                    </div>
                )}

                {status === "validation-error" && (
                    <div className="sbm-progress-track">
                        <div className="sbm-progress-fill--red" />
                    </div>
                )}
            </div>
        </div>,
        document.body,
    );
}

export default SaveBillModal;
