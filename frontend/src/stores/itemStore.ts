import { create } from "zustand";
import type { Item } from "../types/types";
import { getAllItems } from "../services/itemService";

type FetchStatus = "idle" | "loading" | "success" | "error";

interface ItemState {
    items: Item[];
    status: FetchStatus;
    error: string | null;

    loadItemsToStore: (forceRefresh?: boolean) => Promise<void>;
    setItems: (items: Item[]) => void;
    // addItem: (item: Item) => void;
}

export const useItemStore = create<ItemState>((set, get) => ({
    items: [],
    status: "idle",
    error: null,

    loadItemsToStore: async (forceRefresh = false) => {
        const { status } = get();

        if (status === "loading" || (status === "success" && !forceRefresh)) {
            return;
        }

        set({ status: "loading", error: null });

        try {
            const items = (await getAllItems()).data;

            set({
                items,
                status: "success",
                error: null,
            });

            localStorage.setItem("items", JSON.stringify(items));

            console.log("Items Loaded to Store Successfully!");
        } catch (error) {
            set({
                status: "error",
                error:
                    error instanceof Error
                        ? error.message
                        : "Failed to fetch items",
            });

            console.error(
                error instanceof Error
                    ? error.message
                    : "Failed to fetch items",
            );
        }
    },
    setItems: (items) => set({ items }),

    // addItem: (item)=>set({items:[...items, item]})
}));
