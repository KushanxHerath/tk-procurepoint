import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

const api: AxiosInstance = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export async function httpRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const token = localStorage.getItem("authToken");

  const response = await api.request<T>({
    ...config,
    headers: {
      ...config.headers,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });

  return response.data;
}
