import axios from "axios";

import { httpRequest } from "./api";

interface BillRow {
    item_Id: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
}

interface BillToCreate {
    billId: string;
    supplier_id: string;
    supplierName: string;
    billRows: BillRow[];
}

interface BillResponse {
    _id: string;
    billId: string;
    supplier_id: string;
    supplierName: string;
    billRows: BillRow[];
    createdAt: string;
    updatedAt: string;
    __v: number;
}

interface SingleBillSuccessResponse {
    success: boolean;
    message: string;
    data: BillResponse;
}

interface MultipleBillSuccessResponse {
    success: boolean;
    message: string;
    data: BillResponse[];
}

// CREATE
export async function createSingleBill(data: BillToCreate) {
    const result = await httpRequest<SingleBillSuccessResponse>({
        url: "/bills",
        method: "POST",
        data: data,
    });

    console.log(result);
    return result;
}

//READ
export async function getSingleBillById(bill_id: string) {
    const result = await httpRequest<SingleBillSuccessResponse>({
        url: `/bills/${bill_id}`,
        method: "GET",
    });

    console.log(result);
    return result;
}

export async function getMultipleBillsPaginated(
    page: number = 1,
    limit: number = 15,
) {
    const result = await httpRequest<MultipleBillSuccessResponse>({
        url: "/bills",
        method: "GET",
        params: {
            page: page,
            limit: limit,
        },
    });

    return result;
}
