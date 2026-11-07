import type {
    MultipleSupplierSuccessResponse,
    SingleSupplierSuccessResponse,
    Supplier,
} from "../types/types";
import { httpRequest } from "./api";

// CREATE
export async function createSingleSupplier(data: Partial<Supplier>) {
    const result = await httpRequest<SingleSupplierSuccessResponse>({
        url: "/suppliers",
        method: "POST",
        data: data,
    });

    return result;
}

// READ
export async function getAllSuppliers() {
    const result = await httpRequest<MultipleSupplierSuccessResponse>({
        url: "/suppliers/all",
        method: "GET",
    });

    return result;
}

export async function getMultipleSuppliersPaginated(
    page: number = 1,
    limit: number = 15,
) {
    const result = await httpRequest<MultipleSupplierSuccessResponse>({
        url: "/suppliers",
        method: "GET",
        params: { page: page, limit: limit },
    });

    return result;
}

export async function getSingleSupplierByNameOrId(nameOrId: string) {
    const result = await httpRequest<SingleSupplierSuccessResponse>({
        url: `/suppliers/${nameOrId}`,
        method: "GET",
    });

    return result;
}

// UPDATE
export async function updateSingleSupplierById(id: string, data: any) {
    const result = await httpRequest<SingleSupplierSuccessResponse>({
        url: `/suppliers/${id}`,
        method: "PATCH",
        data: data,
    });

    return result;
}

// DELETE
export async function deleteSingleSupplierById(id: string) {
    const result = await httpRequest<SingleSupplierSuccessResponse>({
        url: `/suppliers/${id}`,
        method: "DELETE",
    });

    return result;
}
