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
  }
}

//READ
export async function getAllItems() {
  const result = await httpRequest<MultipleItemSuccessResponse>({
    url: "/items/all",
    method: "GET",
  });

  console.log(result);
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
