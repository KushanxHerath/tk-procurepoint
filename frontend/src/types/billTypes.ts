export type PurchaseType = "Cash" | "Credit";

export interface RubberLatexParametricData {
    parametricKey: "RUBBER_LATEX";
    grossWeight: number;
    tareWeight: number | null;
    latexMass: number;
    metrolacReading: number | null;
    drcFactor: number | null;
    totalDryMass: number;
}

export interface BillRowToCreate {
    key?: string;
    item_id: string;
    itemName: string;
    itemType?: "Flat-Rate" | "Parametric";
    qty: number;
    billedUPrice: number;
    parametricData?: RubberLatexParametricData;
}

export interface BillToCreate {
    billId: string;
    supplier_id: string;
    supplierName: string;
    purchaseType?: PurchaseType;
    billRows: BillRowToCreate[];
    createdOn?: string;
    lastModified?: string;
}

export type BillSortOption =
    | "supplier_asc"
    | "supplier_desc"
    | "date_asc"
    | "date_desc"
    | "total_desc"
    | "total_asc";

export interface GetBillsQueryParams {
    page?: number;
    limit?: number;
    supplierId?: string;
    from?: string;
    to?: string;
    sort?: BillSortOption;
}

export interface BillResponse {
    _id: string;
    billId: string;
    supplier_id: string;
    supplierName: string;
    supplierContactNo?: string;
    purchaseType?: PurchaseType;
    issuedAt?: string | null;
    isPaid?: boolean;
    settledByName?: string;
    issuedByName?: string;
    billRows: BillRowToCreate[];
    total?: number;
    createdAt: string;
    updatedAt: string;
    __v: number;
}

export interface SingleBillSuccessResponse {
    success: boolean;
    message: string;
    data: BillResponse;
}

export interface MultipleBillSuccessResponse {
    success: boolean;
    message: string;
    page: number;
    limit: number;
    count: number;
    totalPages?: number;
    data: BillResponse[];
}
