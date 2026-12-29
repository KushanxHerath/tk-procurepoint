import axios from "axios";
import type {
  Item,
  MultipleItemSuccessResponse,
  SingleItemSuccessResponse,
} from "../types/types";

import { httpRequest } from "./api";

//CREATE
export async function createSingleItem(data: Item) {
  try {
    const result = await httpRequest<SingleItemSuccessResponse>({
      url: "/items",
      method: "POST",
      data: data,
    });

    console.log(result);

    return result;
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      console.error(error.response?.data?.message);
    }
    throw error;
  }
}

//READ
export async function getSingleItemById(id: string) {
  try {
    const result = await httpRequest<SingleItemSuccessResponse>({
      url: `/items/${id}`,
      method: "GET",
    });

    console.log("Single Item Fetched Successfully.");
    console.log(result);

    return result;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(error.response?.data?.message);
    }
  }
}

export async function getAllItems() {
  const result = await httpRequest<MultipleItemSuccessResponse>({
    url: "/items/all",
    method: "GET",
  });

  return result;
}

export async function getMultipleItems(page: number = 1, limit: number = 15) {
  const result = await httpRequest<MultipleItemSuccessResponse>({
    url: "/items",
    method: "GET",
    params: {
      page: page,
      limit: limit,
    },
  });

  return result;
}

//UPDATE
export async function updateSingleItemById(id: string, data: any) {
  const result = await httpRequest<SingleItemSuccessResponse>({
    url: `/items/${id}`,
    method: "PATCH",
    data: data,
  });

  console.log("Item Updated Successfully !");
  console.log(result);
  return result;
}

//DELETE
export async function deleteSingleItemById(
  id: string,
  credentials?: { authUsername?: string; authPassword?: string },
) {
  const result = await httpRequest<SingleItemSuccessResponse>({
    url: `/items/${id}`,
    method: "DELETE",
    data: credentials,
  });

  console.log("Item Deleted Succesfully !");
  console.log(result);
  return result;
}

// DAILY PRICING STATUS & BULK PRICE UPDATE
export interface DailyPriceStatusResponse {
  success: boolean;
  data: {
    date: string;
    isDone: boolean;
    log: {
      date: string;
      status: "updated" | "already_done";
      updatedByName?: string;
      itemsUpdatedCount?: number;
      updatedAt?: string;
    } | null;
  };
}

export interface BulkItemPriceUpdateEntry {
  _id: string;
  unitPrice: number;
  minUnitPrice?: number;
  maxUnitPrice?: number;
}

export async function getDailyPriceStatus(date: string) {
  return httpRequest<DailyPriceStatusResponse>({
    url: "/items/daily-price-status",
    method: "GET",
    params: { date },
  });
}

export async function markDailyPricesDone(date: string) {
  return httpRequest<{ success: boolean; message: string }>({
    url: "/items/daily-price-status/mark-done",
    method: "POST",
    data: { date },
  });
}

export async function bulkUpdateItemPrices(payload: {
  updates: BulkItemPriceUpdateEntry[];
  date: string;
  authUsername?: string;
  authPassword?: string;
}) {
  return httpRequest<MultipleItemSuccessResponse & { updatedCount?: number }>({
    url: "/items/bulk-prices",
    method: "PATCH",
    data: payload,
  });
}

export async function updateCreditPurchasableItems(creditItemIds: string[]) {
  return httpRequest<MultipleItemSuccessResponse>({
    url: "/items/credit-config",
    method: "PATCH",
    data: { creditItemIds },
  });
}
