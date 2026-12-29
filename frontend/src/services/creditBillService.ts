import { httpRequest } from "./api";
import type {
    BillResponse,
    BillSortOption,
    BillToCreate,
    MultipleBillSuccessResponse,
    SingleBillSuccessResponse,
} from "../types/billTypes";

export interface GetCreditBillsQueryParams {
    page?: number;
    limit?: number;
    supplierId?: string;
    from?: string;
    to?: string;
    sort?: BillSortOption;
    itemIds?: string[];
}

export async function createCreditBill(data: BillToCreate) {
    return httpRequest<SingleBillSuccessResponse>({
        url: "/credit-bills",
        method: "POST",
        data: { ...data, purchaseType: "Credit" },
    });
}

export async function getCreditBillsPaginated(
    params: GetCreditBillsQueryParams = {},
) {
    const queryParams: Record<string, string | number> = {
        page: params.page ?? 1,
        limit: params.limit ?? 25,
        ...(params.supplierId && { supplierId: params.supplierId }),
        ...(params.from && { from: params.from }),
        ...(params.to && { to: params.to }),
        ...(params.sort && { sort: params.sort }),
        ...(params.itemIds &&
            params.itemIds.length > 0 && {
                itemIds: params.itemIds.join(","),
            }),
    };

    return httpRequest<MultipleBillSuccessResponse>({
        url: "/credit-bills",
        method: "GET",
        params: queryParams,
    });
}

export interface BulkSettleCreditSuccessResponse {
    success: true;
    message: string;
    data: {
        settledCount: number;
        totalSettledAmount: number;
        settledBillIds: string[];
        settledBills: BillResponse[];
    };
}

export async function settleCreditBill(
    billIdOrObjectId: string,
    credentials: { authUsername?: string; authPassword: string },
) {
    return httpRequest<SingleBillSuccessResponse>({
        url: `/credit-bills/${encodeURIComponent(billIdOrObjectId)}/settle`,
        method: "POST",
        data: credentials,
    });
}

export async function settleMultipleCreditBills(
    billIds: string[],
    credentials: { authUsername?: string; authPassword: string },
) {
    return httpRequest<BulkSettleCreditSuccessResponse>({
        url: "/credit-bills/settle-multiple",
        method: "POST",
        data: {
            billIds,
            ...credentials,
        },
    });
}
