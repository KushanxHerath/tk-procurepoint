import { create } from "zustand";
import type { Item } from "../types/types";
import { getAllItems } from "../services/itemService";

type FetchStatus = "idle" | "loading" | "success" | "error";

interface ItemState {
  items: Item[];
  status: FetchStatus;
  error: string | null;

  fetchItems: () => Promise<void>;
  setItems: (items: Item[]) => void;
  // addItem: (item: Item) => void;
}

export const useItemStore = create<ItemState>((set, get) => ({
  items: [],
  status: "idle",
  error: null,

  fetchItems: async () => {
    const { status } = get();

    if (status === "loading" || status === "success") {
      return;
    }

    set({ status: "loading", error: null });

    try {
      const items = (await getAllItems()).data;
      console.log(items);

      set({
        items: items,
        status: "success",
        error: null,
      });
    } catch (error) {
      set({
        status: "error",
        error: error instanceof Error ? error.message : "Failed to fetch items",
      });
    }
  },

  setItems: (items) => set({ items }),

  // addItem: (item)=>set({items:[...items, item]})
}));
