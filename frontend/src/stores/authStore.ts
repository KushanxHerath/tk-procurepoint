import { create } from "zustand";
import { loginUser } from "../services/authService";

export type UserRole = "Cashier" | "Manager" | "Owner";

export interface AuthUser {
    id: string;
    username: string;
    role: UserRole;
}

interface JwtPayload {
    id?: string;
    role?: UserRole;
    exp?: number;
}

function decodeJwtPayload(token: string): JwtPayload | null {
    try {
        const parts = token.split(".");
        if (parts.length !== 3) return null;
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const json = decodeURIComponent(
            atob(base64)
                .split("")
                .map(
                    (c) =>
                        "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2),
                )
                .join(""),
        );
        return JSON.parse(json) as JwtPayload;
    } catch {
        return null;
    }
}

function loadInitialAuth(): { token: string | null; user: AuthUser | null } {
    const token = localStorage.getItem("authToken");
    if (!token) {
        return { token: null, user: null };
    }

    const payload = decodeJwtPayload(token);
    if (payload?.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        return { token: null, user: null };
    }

    const rawUser = localStorage.getItem("user");
    if (rawUser) {
        try {
            const parsed = JSON.parse(rawUser);
            if (parsed && parsed.role) {
                return {
                    token,
                    user: {
                        id: parsed.id || payload?.id || "",
                        username: parsed.username || "User",
                        role: (parsed.role || payload?.role || "Cashier") as UserRole,
                    },
                };
            }
        } catch {
            // fallback to JWT payload
        }
    }

    if (payload?.role) {
        return {
            token,
            user: {
                id: payload.id || "",
                username: "User",
                role: payload.role,
            },
        };
    }

    return { token: null, user: null };
}

interface AuthState {
    token: string | null;
    user: AuthUser | null;
    login: (username: string, password: string) => Promise<AuthUser>;
    logout: () => void;
    syncFromStorage: () => void;
}

const initial = loadInitialAuth();

export const useAuthStore = create<AuthState>((set) => ({
    token: initial.token,
    user: initial.user,

    login: async (username, password) => {
        const loggedUser = await loginUser(username, password);
        const token = localStorage.getItem("authToken");
        const authUser: AuthUser = {
            id: loggedUser.id,
            username: loggedUser.username,
            role: loggedUser.role as UserRole,
        };
        set({ token, user: authUser });
        return authUser;
    },

    logout: () => {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        set({ token: null, user: null });
    },

    syncFromStorage: () => {
        const current = loadInitialAuth();
        set({ token: current.token, user: current.user });
    },
}));
