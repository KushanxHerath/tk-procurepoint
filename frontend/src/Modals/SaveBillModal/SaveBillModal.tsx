import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, X } from "lucide-react";
import type { PurchaseType } from "../../types/billTypes";
import "./SaveBillModal.css";

export type SaveBillModalStatus =
    | "loading"
    | "success"
    | "validation-error"
    | "api-error";

interface SaveBillModalProps {
    status: SaveBillModalStatus;
    errors: string[];
    purchaseType?: PurchaseType;
    onClose: () => void;
    onSuccessComplete: () => void;
}

function SaveBillModal({
    status,
    errors,
    purchaseType = "Cash",
    onClose,
    onSuccessComplete,
}: SaveBillModalProps) {
    const completedRef = useRef(false);
    const isCredit = purchaseType === "Credit";

    const finishSuccess = () => {
        if (completedRef.current) return;
        completedRef.current = true;
        onSuccessComplete();
    };

    useEffect(() => {
        if (status === "success") {
            completedRef.current = false;
            const timer = setTimeout(() => {
                finishSuccess();
            }, 1600);
            return () => clearTimeout(timer);
        }

        if (status === "validation-error") {
            const timer = setTimeout(() => {
                onClose();
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [status, onClose]);

    const handleCloseClick = () => {
        if (status === "success") {
            finishSuccess();
        } else if (status !== "loading") {
            onClose();
        }
    };

    return createPortal(
        <div
            className="save-bill-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sbm-dialog-title"
            onClick={(e) => e.stopPropagation()}
        >
            <div className={`save-bill-modal save-bill-modal--${status}`}>
                {status !== "loading" && (
                    <button
                        type="button"
                        className="sbm-close-btn"
                        aria-label="Close modal"
                        onClick={handleCloseClick}
                    >
                        <X size={18} strokeWidth={2.3} />
                    </button>
                )}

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
                            ? isCredit
                                ? "Issuing Credit Invoice..."
                                : "Saving Invoice..."
                            : status === "success"
                              ? isCredit
                                  ? "Credit Invoice Issued!"
                                  : "Invoice Saved Successfully!"
                              : isCredit
                                ? "Cannot Issue Credit Invoice"
                                : "Cannot Save Invoice"}
                    </h3>
                </div>

                <div className="sbm-body">
                    {status === "loading" && (
                        <p className="sbm-subtitle">
                            {isCredit
                                ? "Please wait while this credit purchase is being recorded..."
                                : "Please wait while your purchase invoice is being recorded..."}
                        </p>
                    )}

                    {status === "success" && (
                        <p className="sbm-subtitle">
                            {isCredit
                                ? "The credit purchase has been recorded and is ready for printing."
                                : "The purchase record has been saved and is ready for printing."}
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
