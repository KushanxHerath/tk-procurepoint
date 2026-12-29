import { useRef, useState } from "react";
import axios from "axios";
import { Banknote, ShieldCheck, X } from "lucide-react";
import { settleCreditBill } from "../../services/creditBillService";
import type { BillResponse } from "../../types/billTypes";
import { formatPrice } from "../../utility/formatting";

interface SettleCreditModalProps {
    billId: string;
    billDbId: string;
    supplierName: string;
    total: number;
    callerCanSettle: boolean;
    onClose: () => void;
    onSettled: (settledBill: BillResponse) => void;
}

function SettleCreditModal({
    billId,
    billDbId,
    supplierName,
    total,
    callerCanSettle,
    onClose,
    onSettled,
}: SettleCreditModalProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const passwordRef = useRef<HTMLInputElement>(null);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!callerCanSettle && !username.trim()) {
            setError("Please enter an authorized Manager or Owner username.");
            return;
        }
        if (!password) {
            setError(
                callerCanSettle
                    ? "Please enter your password to confirm payment."
                    : "Please enter the authorized password.",
            );
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const res = await settleCreditBill(billDbId || billId, {
                ...(callerCanSettle ? {} : { authUsername: username.trim() }),
                authPassword: password,
            });
            onSettled(res.data);
        } catch (err: unknown) {
            let message = "Failed to settle credit purchase.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            setError(message);
            setSubmitting(false);
        }
    }

    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal edit"
                style={{ width: "430px", maxWidth: "94vw" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="settle-credit-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className="div-header"
                    style={{
                        position: "relative",
                        padding: "16px 44px 12px 20px",
                        textAlign: "left",
                    }}
                >
                    <h3
                        id="settle-credit-title"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                        }}
                    >
                        <Banknote size={20} color="#fd6100" />
                        <span>Pay &amp; Settle Credit Purchase</span>
                    </h3>
                    <p style={{ fontSize: "13px", color: "#574c45" }}>
                        Invoice{" "}
                        <span className="mono bill-id-text">{billId}</span>{" "}
                        &bull; {supplierName} &bull;{" "}
                        <strong className="mono">
                            LKR {formatPrice(total)}
                        </strong>
                    </p>
                    <button
                        type="button"
                        className="page-search-clear"
                        style={{ position: "absolute", top: "12px", right: "12px" }}
                        aria-label="Close"
                        onClick={onClose}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="div-form modal">
                    <form onSubmit={handleSubmit} noValidate>
                        <p
                            style={{
                                fontSize: "13.5px",
                                color: "#3b322b",
                                marginBottom: "12px",
                                fontWeight: 500,
                            }}
                        >
                            Mark this credit purchase as <strong>PAID</strong>{" "}
                            and print the paid receipt?
                        </p>

                        <div className="auth-credential-box">
                            <div className="auth-credential-header">
                                <ShieldCheck
                                    size={18}
                                    className="auth-credential-icon"
                                />
                                <span className="auth-credential-title">
                                    {callerCanSettle
                                        ? "Confirm with your account password"
                                        : "Authorized Manager / Owner Permission is required"}
                                </span>
                            </div>

                            {!callerCanSettle && (
                                <div className="div-input">
                                    <label htmlFor="settle-auth-username">
                                        Username:
                                    </label>
                                    <input
                                        id="settle-auth-username"
                                        type="text"
                                        autoComplete="off"
                                        autoFocus
                                        placeholder="Enter Manager or Owner username"
                                        value={username}
                                        disabled={submitting}
                                        onChange={(e) =>
                                            setUsername(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                passwordRef.current?.focus();
                                            }
                                        }}
                                    />
                                </div>
                            )}

                            <div
                                className="div-input"
                                style={{ marginBottom: 0 }}
                            >
                                <label htmlFor="settle-auth-password">
                                    Password:
                                </label>
                                <input
                                    ref={passwordRef}
                                    id="settle-auth-password"
                                    type="password"
                                    autoComplete="new-password"
                                    autoFocus={callerCanSettle}
                                    placeholder={
                                        callerCanSettle
                                            ? "Enter your password"
                                            : "Enter password"
                                    }
                                    value={password}
                                    disabled={submitting}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {error && <p role="alert">&#8226; {error}</p>}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                disabled={submitting}
                                onClick={onClose}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn orng"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Processing..."
                                    : "Confirm & Print"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default SettleCreditModal;
