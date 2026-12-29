import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

const api: AxiosInstance = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      (error.response?.data as { code?: string } | undefined)?.code ===
        "SESSION_EXPIRED"
    ) {
      window.dispatchEvent(new CustomEvent("tk:session-expired"));
    }
    return Promise.reject(error);
  },
);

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
