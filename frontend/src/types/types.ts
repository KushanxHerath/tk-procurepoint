// ITEMS
export interface DrcLookupEntry {
  metrolacReading: number;
  drcFactor: number;
}

export interface ParametricConfig {
  drcTable?: DrcLookupEntry[];
  unitLabel?: string;
}

export interface Item {
  _id?: string;
  code?: number;
  name: string;
  type: string;
  unitPrice: number;
  minUnitPrice?: number;
  maxUnitPrice?: number;
  formula?: string | null;
  parametricKey?: "RUBBER_LATEX" | null;
  parametricConfig?: ParametricConfig | null;
  isCreditPurchasable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// DYNAMIC ROLE PERMISSIONS
export type PermissionKey =
  | "issueCashPurchase"
  | "viewCreditPurchases"
  | "settleCreditPurchase"
  | "markDailyPricesDone"
  | "viewPurchaseHistoryDirect"
  | "useAuthorizedPurchaseHistory"
  | "addItem"
  | "editItemUnitPriceDirect"
  | "editItemLimitsDirect"
  | "editItemName"
  | "deleteItemDirect"
  | "addSupplier"
  | "editSupplier"
  | "deleteSupplier"
  | "viewReports";

export type RolePermissionMap = Record<PermissionKey, boolean>;

export interface RolePermissionsConfig {
  Cashier: RolePermissionMap;
  Manager: RolePermissionMap;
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
