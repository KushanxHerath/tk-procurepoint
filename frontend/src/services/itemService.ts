import type {
  MultipleItemSuccessResponse,
  SingleItemSuccessResponse,
} from "../types/types";

import { httpRequest } from "./api";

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
