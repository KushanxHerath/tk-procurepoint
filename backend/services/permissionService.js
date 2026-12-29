const RolePermission = require("../models/rolePermission.model");
const Item = require("../models/item.model");
const { RUBBER_LATEX_KEY } = require("../constants/parametricItems");

const PERMISSION_KEYS = [
    // Billing
    "issueCashPurchase",
    "markDailyPricesDone",
    // Credit Purchases
    "settleCreditPurchase",
    "viewCreditPurchases",
    // Purchase History
    "viewPurchaseHistoryDirect",
    "useAuthorizedPurchaseHistory",
    // Items
    "addItem",
    "editItemUnitPriceDirect",
    "editItemLimitsDirect",
    "editItemName",
    "deleteItemDirect",
    // Suppliers
    "addSupplier",
    "editSupplier",
    "deleteSupplier",
    // Analytics
    "viewReports",
];

const DEFAULT_ROLE_PERMISSIONS = {
    Cashier: {
        issueCashPurchase: true,
        viewCreditPurchases: true,
        settleCreditPurchase: false,
        markDailyPricesDone: true,
        viewPurchaseHistoryDirect: false,
        useAuthorizedPurchaseHistory: true,
        addItem: false,
        editItemUnitPriceDirect: false,
        editItemLimitsDirect: false,
        editItemName: false,
        deleteItemDirect: false,
        addSupplier: false,
        editSupplier: false,
        deleteSupplier: false,
        viewReports: false,
    },
    Manager: {
        issueCashPurchase: true,
        viewCreditPurchases: true,
        settleCreditPurchase: true,
        markDailyPricesDone: true,
        viewPurchaseHistoryDirect: false,
        useAuthorizedPurchaseHistory: true,
        addItem: false,
        editItemUnitPriceDirect: true,
        editItemLimitsDirect: false,
        editItemName: false,
        deleteItemDirect: false,
        addSupplier: true,
        editSupplier: true,
        deleteSupplier: false,
        viewReports: false,
    },
};

let cachedRoles = null;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 10_000;

function mergeWithDefaults(rawRoles) {
    const result = {
        Cashier: { ...DEFAULT_ROLE_PERMISSIONS.Cashier },
        Manager: { ...DEFAULT_ROLE_PERMISSIONS.Manager },
    };

    if (rawRoles && typeof rawRoles === "object") {
        for (const role of ["Cashier", "Manager"]) {
            if (rawRoles[role] && typeof rawRoles[role] === "object") {
                for (const key of PERMISSION_KEYS) {
                    if (typeof rawRoles[role][key] === "boolean") {
                        result[role][key] = rawRoles[role][key];
                    }
                }
            }
        }
    }

    return result;
}

function buildOwnerAllTrueMap() {
    const map = {};
    for (const key of PERMISSION_KEYS) {
        map[key] = true;
    }
    return map;
}

async function getRolePermissions(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && cachedRoles && now - cacheLoadedAt < CACHE_TTL_MS) {
        return cachedRoles;
    }

    const doc = await RolePermission.findOne({ key: "default" }).lean();
    cachedRoles = mergeWithDefaults(doc?.roles);
    cacheLoadedAt = now;
    return cachedRoles;
}

async function getEffectivePermissionsForRole(role) {
    if (role === "Owner") {
        return buildOwnerAllTrueMap();
    }
    const roles = await getRolePermissions();
    if (role === "Manager") {
        return { ...roles.Manager };
    }
    return { ...roles.Cashier };
}

async function hasPermission(role, permissionKey) {
    if (role === "Owner") return true;
    if (!PERMISSION_KEYS.includes(permissionKey)) return false;
    const roles = await getRolePermissions();
    return Boolean(roles[role]?.[permissionKey]);
}

async function updateRolePermissions(nextRoles) {
    if (!nextRoles || typeof nextRoles !== "object") {
        throw new Error("Invalid permissions payload.");
    }

    const sanitized = mergeWithDefaults(nextRoles);

    await RolePermission.findOneAndUpdate(
        { key: "default" },
        {
            $set: {
                key: "default",
                roles: sanitized,
            },
        },
        { upsert: true, returnDocument: "after" },
    );

    cachedRoles = sanitized;
    cacheLoadedAt = Date.now();
    return sanitized;
}

function requirePermission(permissionKey) {
    return async (req, res, next) => {
        try {
            const allowed = await hasPermission(req.user?.role, permissionKey);
            if (!allowed) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! You do not have permission to perform this action.",
                });
            }
            return next();
        } catch (err) {
            return res.status(500).json({
                success: false,
                message: err.message,
            });
        }
    };
}

async function ensurePermissionsAndCreditItemsSeeded() {
    let doc = await RolePermission.findOne({ key: "default" });
    if (!doc) {
        doc = await RolePermission.create({
            key: "default",
            roles: mergeWithDefaults(DEFAULT_ROLE_PERMISSIONS),
            creditItemsInitialized: false,
        });
        console.log("Seeded default role permissions.");
    } else {
        const merged = mergeWithDefaults(doc.roles);
        if (JSON.stringify(merged) !== JSON.stringify(doc.roles)) {
            doc.roles = merged;
            doc.markModified("roles");
            await doc.save();
        }
    }

    cachedRoles = mergeWithDefaults(doc.roles);
    cacheLoadedAt = Date.now();

    if (!doc.creditItemsInitialized) {
        const allItems = await Item.find({}).select("name parametricKey").lean();
        const creditIds = [];
        const cashOnlyIds = [];

        for (const it of allItems) {
            const isLatex = it.parametricKey === RUBBER_LATEX_KEY;
            const isRubber =
                /^rubber\s*(\||$)/i.test((it.name || "").trim()) &&
                !/ottapalu|ඔට්ටපාලු/i.test(it.name || "");
            if (isLatex || isRubber) {
                creditIds.push(it._id);
            } else {
                cashOnlyIds.push(it._id);
            }
        }

        if (creditIds.length > 0) {
            await Item.updateMany(
                { _id: { $in: creditIds } },
                { $set: { isCreditPurchasable: true } },
            );
        }
        if (cashOnlyIds.length > 0) {
            await Item.updateMany(
                { _id: { $in: cashOnlyIds } },
                { $set: { isCreditPurchasable: false } },
            );
        }

        doc.creditItemsInitialized = true;
        await doc.save();
        console.log(
            `Initialized credit-purchasable items (${creditIds.length} enabled).`,
        );
    }
}

module.exports = {
    PERMISSION_KEYS,
    DEFAULT_ROLE_PERMISSIONS,
    getRolePermissions,
    getEffectivePermissionsForRole,
    hasPermission,
    updateRolePermissions,
    requirePermission,
    ensurePermissionsAndCreditItemsSeeded,
};
