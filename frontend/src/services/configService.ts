import { httpRequest } from "./api";
import type {
    PermissionKey,
    RolePermissionMap,
    RolePermissionsConfig,
} from "../types/types";

export interface PermissionsApiResponse {
    success: boolean;
    message?: string;
    data: {
        role: "Cashier" | "Manager" | "Owner";
        keys: PermissionKey[];
        effectivePermissions: RolePermissionMap;
        roles?: RolePermissionsConfig;
    };
}

export async function fetchRolePermissions() {
    return httpRequest<PermissionsApiResponse>({
        url: "/config/permissions",
        method: "GET",
    });
}

export async function updateRolePermissionsApi(roles: RolePermissionsConfig) {
    return httpRequest<PermissionsApiResponse>({
        url: "/config/permissions",
        method: "PUT",
        data: { roles },
    });
}
