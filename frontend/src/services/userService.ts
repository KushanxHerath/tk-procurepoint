import type {
  MultipleUserSuccessResponse,
  SingleUserSuccessResponse,
  User,
} from "../types/types";
import { httpRequest } from "./api";

// CREATE (Owner only)
export async function createSingleUser(
  data: Omit<User, "_id" | "id" | "createdAt" | "updatedAt">,
) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: "/users",
    method: "POST",
    data,
  });

  return result;
}

// READ
export async function getMyProfile() {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: "/users/me",
    method: "GET",
  });

  return result;
}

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

// UPDATE OWN PROFILE
export async function updateMyProfile(
  data: Partial<
    Pick<
      User,
      "firstName" | "lastName" | "username" | "avatar" | "memberSince"
    >
  >,
) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: "/users/profile",
    method: "PATCH",
    data,
  });

  return result;
}

// CHANGE OWN PASSWORD
export async function changeMyPassword(data: {
  currentPassword: string;
  newPassword: string;
}) {
  const result = await httpRequest<{ success: boolean; message: string }>({
    url: "/users/change-password",
    method: "PATCH",
    data,
  });

  return result;
}

// UPDATE USER BY ID (Owner)
export async function updateSingleUserById(id: string, data: any) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: `/users/${id}`,
    method: "PATCH",
    data,
  });

  return result;
}

// DELETE USER BY ID (Owner)
export async function deleteSingleUserById(id: string, authPassword: string) {
  const result = await httpRequest<SingleUserSuccessResponse>({
    url: `/users/${id}`,
    method: "DELETE",
    data: { authPassword },
  });

  return result;
}
