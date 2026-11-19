// ITEMS
export interface Item {
  _id?: string;
  code?: number;
  name: string;
  type: string;
  unitPrice: number;
  minUnitPrice?: number;
  maxUnitPrice?: number;
  createdAt?: string;
  updatedAt?: string;
}

// SUPPLIERS
export interface Supplier {
  _id?: string;
  name: string;
  contactNo: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  _id?: string;
  id?: string;
  firstName: string;
  lastName: string;
  username: string;
  password?: string;
  role: "Cashier" | "Manager" | "Owner";
  avatar?: string;
  memberSince?: string;
  createdAt?: string;
  updatedAt?: string;
}

//API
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

export type MultipleSupplierSuccessResponse = ApiSuccessResponse<Supplier[]>;
export type SingleSupplierSuccessResponse = ApiSuccessResponse<Supplier>;

export type MultipleUserSuccessResponse = ApiSuccessResponse<User[]>;
export type SingleUserSuccessResponse = ApiSuccessResponse<User>;
