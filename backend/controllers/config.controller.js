const {
    PERMISSION_KEYS,
    getRolePermissions,
    getEffectivePermissionsForRole,
    updateRolePermissions,
} = require("../services/permissionService");

async function getPermissions(req, res) {
    try {
        const [roles, effectivePermissions] = await Promise.all([
            getRolePermissions(),
            getEffectivePermissionsForRole(req.user?.role),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                role: req.user?.role || "Cashier",
                keys: PERMISSION_KEYS,
                effectivePermissions,
                ...(req.user?.role === "Owner" ? { roles } : {}),
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

async function savePermissions(req, res) {
    try {
        const { roles } = req.body || {};
        if (!roles || typeof roles !== "object") {
            return res.status(400).json({
                success: false,
                message: "Role permissions payload is required.",
            });
        }

        const updated = await updateRolePermissions(roles);
        const effectivePermissions = await getEffectivePermissionsForRole(
            req.user?.role,
        );

        return res.status(200).json({
            success: true,
            message: "Role permissions updated successfully.",
            data: {
                role: req.user?.role || "Owner",
                keys: PERMISSION_KEYS,
                roles: updated,
                effectivePermissions,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

module.exports = {
    getPermissions,
    savePermissions,
};
