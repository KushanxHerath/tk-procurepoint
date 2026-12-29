const STORAGE_KEY = "tk_ph_owner_auth";

export interface StoredOwnerViewAuth {
    token: string;
    authorizedByName: string;
    expiresAt: number;
    userId: string;
}

export function clearOwnerViewAuth(): void {
    localStorage.removeItem(STORAGE_KEY);
}

export function setOwnerViewAuth(data: StoredOwnerViewAuth): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getOwnerViewAuth(
    currentUserId?: string,
): StoredOwnerViewAuth | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw) as Partial<StoredOwnerViewAuth>;
        if (
            !parsed ||
            typeof parsed.token !== "string" ||
            !parsed.token ||
            typeof parsed.expiresAt !== "number" ||
            typeof parsed.userId !== "string"
        ) {
            clearOwnerViewAuth();
            return null;
        }

        if (parsed.expiresAt <= Date.now()) {
            clearOwnerViewAuth();
            return null;
        }

        if (currentUserId && parsed.userId !== currentUserId) {
            clearOwnerViewAuth();
            return null;
        }

        return {
            token: parsed.token,
            authorizedByName: parsed.authorizedByName || "Owner",
            expiresAt: parsed.expiresAt,
            userId: parsed.userId,
        };
    } catch {
        clearOwnerViewAuth();
        return null;
    }
}

export function getValidOwnerViewAuthToken(): string | null {
    let currentUserId: string | undefined;
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
        try {
            const parsed = JSON.parse(rawUser) as { id?: string; _id?: string };
            currentUserId = parsed.id || parsed._id;
        } catch {
            // ignore
        }
    }

    return getOwnerViewAuth(currentUserId)?.token ?? null;
}
