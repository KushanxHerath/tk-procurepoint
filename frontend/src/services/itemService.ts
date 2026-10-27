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
