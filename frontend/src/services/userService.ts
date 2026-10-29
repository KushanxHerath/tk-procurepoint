import type {
  MultipleUserSuccessResponse,
  SingleUserSuccessResponse,
  User,
} from "../types/types";
import { httpRequest } from "./api";

// CREATE
export async function createSingleUser(data: User) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: "/users",
    method: "POST",
    data: data,
  });

  return result;
}

// READ
export async function getAllUsers() {
  const result = await httpRequest<MultipleUserSuccessResponse>({
    url: "/users",
    method: "GET",
  });

  return result;
}

export async function getSingleUserById(id: string) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: `/users/${id}`,
    method: "GET",
  });

  return result;
}

// UPDATE
export async function updateSingleUserById(id: string, data: any) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: `/users/${id}`,
    method: "PATCH",
    data: data,
  });

  return result;
}

// DELETE
export async function deleteSingleUserById(id: string) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: `/users/${id}`,
    method: "DELETE",
  });

  return result;
}
