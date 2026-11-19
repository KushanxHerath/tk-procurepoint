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
