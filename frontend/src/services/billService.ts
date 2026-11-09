import axios from "axios";

import { httpRequest } from "./api";
import type {
    BillToCreate,
    MultipleBillSuccessResponse,
    SingleBillSuccessResponse,
} from "../types/billTypes";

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
