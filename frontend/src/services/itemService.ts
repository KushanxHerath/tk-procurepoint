import type { Item } from "../types/types";
import { httpRequest } from "./api";

const ENDPOINT = "items";

// export async function getItems(signal?: AbortSignal): Promise<ItemResponse> {
//   const items = await httpRequest<ItemResponse>({
//     url: ENDPOINT,
//     method: "GET",
//     signal,
//   });

//   return items;
// }

export async function getItems() {}
