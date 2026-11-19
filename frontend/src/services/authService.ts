import type { User } from "../types/types";

const API_URL = "http://localhost:5000/api";

interface LoginResponse {
  success: boolean;
  message: string;
  result: {
    token: string;
    user: User;
  };
}

export async function loginUser(username: string, password: string) {
  const response = await fetch(`${API_URL}/users/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: username.trim().toLowerCase(),
      password,
    }),
  });

  const data: LoginResponse = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Login failed");
  }

  localStorage.setItem("authToken", data.result.token);
  localStorage.setItem("user", JSON.stringify(data.result.user));

  return data.result.user;
}
