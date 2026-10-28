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
      data: {
        name: "mid rib ඉරටු",
        type: "Flat-Rate",
        unitPrice: 200,
      },
    });

    console.log(result);

    return result;
  } catch (error) {
    console.error(error);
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
