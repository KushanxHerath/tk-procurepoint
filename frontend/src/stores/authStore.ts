import { create } from "zustand";
import { loginUser } from "../services/authService";
import { getMyProfile } from "../services/userService";
import type { User } from "../types/types";
import { clearOwnerViewAuth } from "../utility/ownerViewAuth";

export type UserRole = "Cashier" | "Manager" | "Owner";

export interface AuthUser {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    role: UserRole;
    avatar: string;
    memberSince?: string;
    createdAt?: string;
    updatedAt?: string;
}

interface JwtPayload {
    id?: string;
    role?: UserRole;
    loginDate?: string;
    iat?: number;
    exp?: number;
}

function getSriLankaDateStr(date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

export const AVAILABLE_AVATARS: { file: string; label: string }[] = [
    { file: "user.webp", label: "Default" },
    { file: "lion.webp", label: "Lion" },
    { file: "dragon.webp", label: "Dragon" },
    { file: "panda.webp", label: "Panda" },
    { file: "bear.webp", label: "Bear" },
    { file: "dog.webp", label: "Dog" },
    { file: "giraffe.webp", label: "Giraffe" },
    { file: "koi.webp", label: "Koi" },
    { file: "duck.webp", label: "Duck" },
    { file: "cow.webp", label: "Cow" },
    { file: "lion-dance.webp", label: "Lion Dance" },
    { file: "ganesha.webp", label: "Ganesha" },
];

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

function normalizeUserObject(
    raw: Partial<User> & { id?: string },
    fallbackPayload?: JwtPayload | null,
): AuthUser {
    return {
        id: raw.id || raw._id || fallbackPayload?.id || "",
        firstName: raw.firstName || "",
        lastName: raw.lastName || "",
        username: (raw.username || "user").toLowerCase(),
        role: (raw.role || fallbackPayload?.role || "Cashier") as UserRole,
        avatar: raw.avatar || "user.webp",
        memberSince: raw.memberSince || raw.createdAt,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
    };
}

function isPayloadExpiredForToday(payload: JwtPayload | null): boolean {
    if (!payload) return true;
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
        return true;
    }
    const todayStr = getSriLankaDateStr(new Date());
    const tokenDayStr =
        payload.loginDate ||
        (typeof payload.iat === "number"
            ? getSriLankaDateStr(new Date(payload.iat * 1000))
            : null);
    if (tokenDayStr && tokenDayStr !== todayStr) {
        return true;
    }
    return false;
}

function loadInitialAuth(): { token: string | null; user: AuthUser | null } {
    const token = localStorage.getItem("authToken");
    if (!token) {
        return { token: null, user: null };
    }

    const payload = decodeJwtPayload(token);
    if (isPayloadExpiredForToday(payload)) {
        clearOwnerViewAuth();
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        return { token: null, user: null };
    }

    const rawUser = localStorage.getItem("user");
    if (rawUser) {
        try {
            const parsed = JSON.parse(rawUser);
            if (parsed && (parsed.role || payload?.role)) {
                return {
                    token,
                    user: normalizeUserObject(parsed, payload),
                };
            }
        } catch {
            // fallback to JWT payload
        }
    }

    if (payload?.role) {
        return {
            token,
            user: normalizeUserObject({}, payload),
        };
    }

    return { token: null, user: null };
}

interface AuthState {
    token: string | null;
    user: AuthUser | null;
    login: (username: string, password: string) => Promise<AuthUser>;
    logout: () => void;
    updateUserInStore: (updated: Partial<AuthUser>) => void;
    refreshProfile: () => Promise<void>;
    syncFromStorage: () => void;
    ensureDailySessionValid: () => boolean;
}

const initial = loadInitialAuth();

export const useAuthStore = create<AuthState>((set, get) => ({
    token: initial.token,
    user: initial.user,

    login: async (username, password) => {
        clearOwnerViewAuth();
        const loggedUser = await loginUser(username, password);
        const token = localStorage.getItem("authToken");
        const authUser = normalizeUserObject(loggedUser);
        localStorage.setItem("user", JSON.stringify(authUser));
        clearOwnerViewAuth();
        set({ token, user: authUser });
        return authUser;
    },

    logout: () => {
        clearOwnerViewAuth();
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        set({ token: null, user: null });
    },

    updateUserInStore: (updated) => {
        const current = get().user;
        if (!current) return;
        const merged: AuthUser = { ...current, ...updated };
        localStorage.setItem("user", JSON.stringify(merged));
        set({ user: merged });
    },

    refreshProfile: async () => {
        const { token } = get();
        if (!token) return;
        try {
            const response = await getMyProfile();
            if (response?.data) {
                const fresh = normalizeUserObject(response.data);
                localStorage.setItem("user", JSON.stringify(fresh));
                set({ user: fresh });
            }
        } catch {
            // ignore background sync failures
        }
    },

    syncFromStorage: () => {
        const current = loadInitialAuth();
        set({ token: current.token, user: current.user });
    },

    ensureDailySessionValid: () => {
        const activeToken =
            localStorage.getItem("authToken") || get().token || "";
        if (!activeToken) {
            if (get().token || get().user) {
                get().logout();
            }
            return false;
        }
        const payload = decodeJwtPayload(activeToken);
        if (isPayloadExpiredForToday(payload)) {
            get().logout();
            return false;
        }
        return true;
    },
}));

if (typeof window !== "undefined") {
    window.addEventListener("tk:session-expired", () => {
        useAuthStore.getState().logout();
    });
}
