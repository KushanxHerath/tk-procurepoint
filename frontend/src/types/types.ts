// ITEMS
export interface Item {
  _id?: string;
  name: string;
  type: string;
  unitPrice: number;
  createdAt?: string;
  updatedAt?: string;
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

export type MultipleItemSuccessResponse = ApiSuccessResponse<Item[]>;
export type SingleItemSuccessResponse = ApiSuccessResponse<Item>;
