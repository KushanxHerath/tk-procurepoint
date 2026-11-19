import { create } from "zustand";
import { loginUser } from "../services/authService";
import { getMyProfile } from "../services/userService";
import type { User } from "../types/types";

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
    exp?: number;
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
}

const initial = loadInitialAuth();

export const useAuthStore = create<AuthState>((set, get) => ({
    token: initial.token,
    user: initial.user,

    login: async (username, password) => {
        const loggedUser = await loginUser(username, password);
        const token = localStorage.getItem("authToken");
        const authUser = normalizeUserObject(loggedUser);
        localStorage.setItem("user", JSON.stringify(authUser));
        set({ token, user: authUser });
        return authUser;
    },

    logout: () => {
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
}));
