// ITEMS
export interface Item {
  _id: string;
  name: string;
  unitPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface ItemSuccessResponse<T> {
  success: boolean;
  message: string;
  page?: number;
  limit?: number;
  totalItems?: number;
  data: T;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  page?: number;
  limit?: number;
  totalItems?: number;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
