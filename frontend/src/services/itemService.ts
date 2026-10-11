import type { Item } from "../types/types";

const API_URL = "http://localhost:5000/api/items";

export async function getItems(): Promise<Item[]> {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Please log in first");
  }

  const response = await fetch(API_URL, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  const data = await response.json();

  return data.data as Item[];
}
