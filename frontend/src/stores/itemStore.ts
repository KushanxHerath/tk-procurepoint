import { create } from "zustand";
import type { Item } from "../types/types";
import { getItems } from "../services/itemService";

type FetchStatus = "idle" | "loading" | "success" | "error";

interface ItemState {
  items: Item[];
  status: FetchStatus;
  error: string | null;

  fetchItems: () => Promise<void>;
  setItems: (items: Item[]) => void;
}

export const useItemStore = create<ItemState>((set, get) => ({
  items: [],
  status: "idle",
  error: null,

  fetchItems: async () => {
    const { status } = get();

    // Don't fetch again if already loaded or loading
    if (status === "loading" || status === "success") {
      return;
    }

    set({ status: "loading", error: null });

    try {
      const items = await getItems();

      set({
        items,
        status: "success",
      });

      console.log("Items Loaded");
      console.log(items);
    } catch (error) {
      set({
        status: "error",
        error: error instanceof Error ? error.message : "Something went wrong",
      });
    }
  },

  setItems: (items) => set({ items }),
}));
