import { httpRequest } from "./api";
import type {
    BillToCreate,
    GetBillsQueryParams,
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
        url: `/bills/${encodeURIComponent(bill_id)}`,
        method: "GET",
    });

    console.log(result);
    return result;
}

export async function getMultipleBillsPaginated(
    paramsOrPage: GetBillsQueryParams | number = 1,
    limitArg: number = 25,
) {
    const queryParams: GetBillsQueryParams =
        typeof paramsOrPage === "number"
            ? { page: paramsOrPage, limit: limitArg }
            : {
                  page: paramsOrPage.page ?? 1,
                  limit: paramsOrPage.limit ?? 25,
                  ...(paramsOrPage.supplierId && {
                      supplierId: paramsOrPage.supplierId,
                  }),
                  ...(paramsOrPage.from && { from: paramsOrPage.from }),
                  ...(paramsOrPage.to && { to: paramsOrPage.to }),
                  ...(paramsOrPage.sort && { sort: paramsOrPage.sort }),
              };

    const result = await httpRequest<MultipleBillSuccessResponse>({
        url: "/bills",
        method: "GET",
        params: queryParams,
    });

    return result;
}
