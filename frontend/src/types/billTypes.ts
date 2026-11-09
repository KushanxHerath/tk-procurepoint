export interface BillRowToCreate {
    key?: string;
    item_id: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
}

export interface BillToCreate {
    billId: string;
    supplier_id: string;
    supplierName: string;
    billRows: BillRowToCreate[];
}

interface BillResponse {
    _id: string;
    billId: string;
    supplier_id: string;
    supplierName: string;
    billRows: BillRowToCreate[];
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
    data: BillResponse[];
}
