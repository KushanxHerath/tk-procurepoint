import { useRef, useState } from "react";
import axios from "axios";
import { ShieldCheck } from "lucide-react";
import { authorizePurchaseHistoryView } from "../../services/billService";

interface OwnerAuthViewModalProps {
    onClose: () => void;
    onAuthorized: (data: {
        token: string;
        authorizedByName: string;
        expiresAt: number;
    }) => void;
}

function OwnerAuthViewModal({
    onClose,
    onAuthorized,
}: OwnerAuthViewModalProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const passwordInputRef = useRef<HTMLInputElement>(null);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!username.trim() || !password) {
            setError("Please enter both Owner username and password.");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const res = await authorizePurchaseHistoryView(
                username.trim(),
                password,
            );
            const expiresAtMs = new Date(res.data.expiresAt).getTime();
            onAuthorized({
                token: res.data.viewAuthToken,
                authorizedByName: res.data.authorizedByName,
                expiresAt: Number.isFinite(expiresAtMs)
                    ? expiresAtMs
                    : Date.now() + 30 * 60 * 1000,
            });
        } catch (err: unknown) {
            let message = "Authorization failed.";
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
                style={{ width: "410px" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="owner-auth-view-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="owner-auth-view-title">Authorized View</h3>
                    <p style={{ fontSize: "13.5px", color: "#574c45" }}>
                        Enter Owner credentials to view Purchase History
                    </p>
                </div>

                <div className="div-form modal">
                    <form onSubmit={handleSubmit} noValidate>
                        <div className="auth-credential-box">
                            <div className="auth-credential-header">
                                <ShieldCheck
                                    size={18}
                                    className="auth-credential-icon"
                                />
                                <span className="auth-credential-title">
                                    Authorized Owner Permission is required
                                </span>
                            </div>

                            <div className="div-input">
                                <label htmlFor="ph-owner-username">
                                    Owner Username:
                                </label>
                                <input
                                    id="ph-owner-username"
                                    type="text"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="Enter Owner username"
                                    value={username}
                                    disabled={submitting}
                                    onChange={(e) =>
                                        setUsername(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            passwordInputRef.current?.focus();
                                        }
                                    }}
                                />
                            </div>

                            <div className="div-input">
                                <label htmlFor="ph-owner-password">
                                    Owner Password:
                                </label>
                                <input
                                    ref={passwordInputRef}
                                    id="ph-owner-password"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="Enter Owner password"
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
                                className="btn ph-auth-btn"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Verifying..."
                                    : "Authorize & View"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default OwnerAuthViewModal;
