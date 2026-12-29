import { useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { useItemStore } from "../../stores/itemStore";
import { useSupplierStore } from "../../stores/supplierStore";
import "./Login.css";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const token = useAuthStore((state) => state.token);
    const user = useAuthStore((state) => state.user);
    const login = useAuthStore((state) => state.login);

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const passwordInputRef = useRef<HTMLInputElement>(null);

    if (token && user) {
        return <Navigate to="/" replace />;
    }

    const fromPath =
        (location.state as { from?: string } | null)?.from || "/";

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!username.trim() || !password) {
            setError("Please enter both username and password.");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            await login(username.trim(), password);
            useItemStore.getState().loadItemsToStore(true);
            useSupplierStore.getState().syncSuppliers();
            navigate(fromPath, { replace: true });
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Invalid username or password.",
            );
            setSubmitting(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-header">
                    <div className="login-logo">TK</div>
                    <div className="login-brand">TK ProcurePoint</div>
                    <p className="login-subtitle">
                        Sign in to your staff account to continue
                    </p>
                </div>

                <div className="login-body">
                    <form
                        className="login-form"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div className="login-field">
                            <label htmlFor="login-username">Username</label>
                            <input
                                id="login-username"
                                type="text"
                                autoComplete="username"
                                autoFocus
                                placeholder="Enter username"
                                value={username}
                                disabled={submitting}
                                onChange={(e) => setUsername(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        passwordInputRef.current?.focus();
                                    }
                                }}
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="login-password">Password</label>
                            <input
                                ref={passwordInputRef}
                                id="login-password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="Enter password"
                                value={password}
                                disabled={submitting}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        {error && (
                            <div className="login-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn orng login-submit-btn"
                            disabled={submitting}
                        >
                            {submitting ? "Signing in..." : "Sign In"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default Login;
