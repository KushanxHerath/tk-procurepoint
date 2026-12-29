import { useRef, useState } from "react";
import axios from "axios";
import { Banknote, ShieldCheck, X } from "lucide-react";
import { settleMultipleCreditBills } from "../../services/creditBillService";
import type { BillResponse } from "../../types/billTypes";
import { calculateBillTotal, formatPrice } from "../../utility/formatting";

interface CreditSettlementModalProps {
    selectedBills: BillResponse[];
    totalAmount: number;
    callerCanSettle: boolean;
    onClose: () => void;
    onSettled: (result: {
        settledCount: number;
        totalSettledAmount: number;
        settledBillIds: string[];
        settledBills: BillResponse[];
    }) => void;
}

function CreditSettlementModal({
    selectedBills,
    totalAmount,
    callerCanSettle,
    onClose,
    onSettled,
}: CreditSettlementModalProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const passwordRef = useRef<HTMLInputElement>(null);

    const count = selectedBills.length;
    const singleBill = count === 1 ? selectedBills[0] : null;

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!callerCanSettle && !username.trim()) {
            setError("Please enter an authorized Manager or Owner username.");
            return;
        }
        if (!password) {
            setError(
                callerCanSettle
                    ? "Please enter your password to confirm settlement."
                    : "Please enter the authorized password.",
            );
            return;
        }

        const idsToSettle = selectedBills.map((b) => b._id || b.billId);
        if (idsToSettle.length === 0) return;

        setSubmitting(true);
        setError(null);

        try {
            const res = await settleMultipleCreditBills(idsToSettle, {
                ...(callerCanSettle ? {} : { authUsername: username.trim() }),
                authPassword: password,
            });
            onSettled(res.data);
        } catch (err: unknown) {
            let message = "Failed to settle selected credit purchase(s).";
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
                style={{ width: "450px", maxWidth: "94vw" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="credit-settlement-modal-title"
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
                        id="credit-settlement-modal-title"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                        }}
                    >
                        <Banknote size={20} color="#fd6100" />
                        <span>Credit Settlement</span>
                    </h3>
                    <p style={{ fontSize: "13px", color: "#574c45" }}>
                        {singleBill ? (
                            <>
                                Invoice{" "}
                                <span className="mono bill-id-text">
                                    {singleBill.billId}
                                </span>{" "}
                                &bull; {singleBill.supplierName}
                            </>
                        ) : (
                            <>
                                {count} selected credit purchases ready for
                                settlement
                            </>
                        )}
                    </p>
                    <button
                        type="button"
                        className="page-search-clear"
                        style={{
                            position: "absolute",
                            top: "12px",
                            right: "12px",
                        }}
                        aria-label="Close"
                        disabled={submitting}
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
                                marginBottom: "10px",
                                fontWeight: 500,
                                lineHeight: 1.45,
                            }}
                        >
                            {count === 1
                                ? "Settle this credit purchase as PAID and print the paid invoice?"
                                : `Settle these ${count} selected credit purchases as PAID and print their paid invoices?`}
                        </p>

                        {count > 1 && count <= 5 && (
                            <div
                                style={{
                                    backgroundColor: "#fffbf7",
                                    border: "1px solid #ead8c3",
                                    borderRadius: "6px",
                                    padding: "7px 11px",
                                    marginBottom: "10px",
                                    maxHeight: "108px",
                                    overflowY: "auto",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "3px",
                                    fontSize: "12.5px",
                                }}
                            >
                                {selectedBills.map((b) => (
                                    <div
                                        key={b._id || b.billId}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: "8px",
                                            color: "#3b322b",
                                        }}
                                    >
                                        <span>
                                            <span className="mono bill-id-text">
                                                {b.billId}
                                            </span>{" "}
                                            &bull;{" "}
                                            <span style={{ fontWeight: 500 }}>
                                                {b.supplierName}
                                            </span>
                                        </span>
                                        <span
                                            className="mono"
                                            style={{ fontWeight: 500 }}
                                        >
                                            {formatPrice(
                                                calculateBillTotal(
                                                    b.billRows,
                                                    b.total,
                                                ),
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "12px",
                                backgroundColor: "#fff7ed",
                                border: "1.5px solid #fd6100",
                                borderRadius: "7px",
                                padding: "10px 14px",
                                marginBottom: "14px",
                            }}
                        >
                            <span
                                style={{
                                    fontSize: "13.5px",
                                    fontWeight: 600,
                                    color: "#7c2d12",
                                }}
                            >
                                Total Going to Pay:
                            </span>
                            <strong
                                className="mono"
                                style={{
                                    fontSize: "16px",
                                    fontWeight: 700,
                                    color: "#141414",
                                }}
                            >
                                LKR {formatPrice(totalAmount)}
                            </strong>
                        </div>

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
                                    <label htmlFor="bulk-settle-auth-username">
                                        Username:
                                    </label>
                                    <input
                                        id="bulk-settle-auth-username"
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
                                <label htmlFor="bulk-settle-auth-password">
                                    Password:
                                </label>
                                <input
                                    ref={passwordRef}
                                    id="bulk-settle-auth-password"
                                    type="password"
                                    autoComplete="new-password"
                                    autoFocus={callerCanSettle}
                                    placeholder={
                                        callerCanSettle
                                            ? "Enter your password"
                                            : "Enter authorized password"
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
                                {submitting ? "Processing..." : "Settle & Pay"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default CreditSettlementModal;
