const mongoose = require("mongoose");
const Counter = require("../models/counter.model");
const Item = require("../models/item.model");
const User = require("../models/user.model");
const DailyPriceLog = require("../models/dailyPriceLog.model");
const RolePermission = require("../models/rolePermission.model");
const { hasPermission } = require("../services/permissionService");

function getFallbackLocalDateStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getUserDisplayName(user) {
    if (!user) return "";
    const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
    return full || user.username || "";
}
/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */

// CREATE
async function createSingleItem(req, res) {
    try {
        const unitPrice = Number(req.body.unitPrice);
        const minUnitPrice = Number(req.body.minUnitPrice);
        const maxUnitPrice = Number(req.body.maxUnitPrice);

        if (
            !Number.isFinite(unitPrice) ||
            !Number.isFinite(minUnitPrice) ||
            !Number.isFinite(maxUnitPrice)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Default Unit Price, Min Unit Price, and Max Unit Price must be valid numbers.",
            });
        }

        if (minUnitPrice < 0 || maxUnitPrice <= 0) {
            return res.status(400).json({
                success: false,
                message: "Price limits must be greater than zero.",
            });
        }

        if (minUnitPrice > maxUnitPrice) {
            return res.status(400).json({
                success: false,
                message:
                    "Min Unit Price cannot be greater than Max Unit Price.",
            });
        }

        if (unitPrice < minUnitPrice || unitPrice > maxUnitPrice) {
            return res.status(400).json({
                success: false,
                message:
                    "Default Unit Price must be between Min Unit Price and Max Unit Price.",
            });
        }

        const counter = await Counter.findOneAndUpdate(
            { name: "ItemCode" },
            { $inc: { value: 1 } },
            { new: true },
        );

        if (!counter) {
            return res.status(500).json({
                success: false,
                message: "Item counter not found.",
            });
        }

        const newItem = await Item.create({
            ...req.body,
            unitPrice,
            minUnitPrice,
            maxUnitPrice,
            code: counter.value,
        });

        return res.status(201).json({
            success: true,
            message: "Item created successfully.",
            data: newItem,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

//READ
async function getAllItems(req, res) {
    try {
        const items = await Item.find().sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Items retrieved successfully",
            data: items,
        });
    } catch (error) {
        console.error("getAllItems error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve items",
        });
    }
}
async function getMultipleItemsPaginated(req, res) {
    try {
        const limit = parseInt(req.query.limit) || 15;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const [items, totalItems] = await Promise.all([
            Item.find().skip(skip).limit(limit),
            Item.countDocuments(),
        ]);

        res.status(200).json({
            success: true,
            message: "Items fetched successfully.",
            page,
            limit,
            totalItems,
            data: items,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getSingleItemById(req, res) {
    try {
        const { id } = req.params;
        const item = await Item.findById(id);

        if (!item) {
            return res
                .status(404)
                .json({ success: false, message: "Item not found." });
        }

        res.status(200).json({
            success: true,
            message: "Item fetched succesfully.",
            data: item,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

//UPDATE
async function updateSingleItembyId(req, res) {
    try {
        const { id } = req.params;
        const { authUsername, authPassword, ...updatePayload } = req.body;

        const existingItem = await Item.findById(id);
        if (!existingItem) {
            return res
                .status(404)
                .json({ success: false, message: "Item not found." });
        }

        const isNameChanged =
            typeof updatePayload.name === "string" &&
            updatePayload.name.trim() !== existingItem.name.trim();

        const isMinChanged =
            updatePayload.minUnitPrice !== undefined &&
            Number(updatePayload.minUnitPrice) !==
                Number(existingItem.minUnitPrice ?? 0);

        const isMaxChanged =
            updatePayload.maxUnitPrice !== undefined &&
            Number(updatePayload.maxUnitPrice) !==
                Number(existingItem.maxUnitPrice ?? 0);

        const isMinMaxChanged = isMinChanged || isMaxChanged;

        const currentRole = req.user?.role;
        const canEditName = await hasPermission(currentRole, "editItemName");
        const canEditLimitsDirect = await hasPermission(
            currentRole,
            "editItemLimitsDirect",
        );
        const canEditPriceDirect = await hasPermission(
            currentRole,
            "editItemUnitPriceDirect",
        );

        if (!canEditName && isNameChanged) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to edit an item's name.",
            });
        }

        const needsLimitAuth = isMinMaxChanged && !canEditLimitsDirect;
        const needsPriceAuth = !isMinMaxChanged && !canEditPriceDirect;

        if (currentRole === "Owner") {
            if (!authPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Owner password is required to update an item.",
                });
            }

            const ownerUser = await User.findById(req.user._id);
            if (
                !ownerUser ||
                !(await ownerUser.matchPassword(String(authPassword)))
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid Owner password.",
                });
            }
        } else if (needsLimitAuth || needsPriceAuth) {
            const requiredPerm = needsLimitAuth
                ? "editItemLimitsDirect"
                : "editItemUnitPriceDirect";
            const roleLabel = needsLimitAuth ? "Owner" : "Manager or Owner";

            if (!authUsername || !authPassword) {
                return res.status(401).json({
                    success: false,
                    message: `${roleLabel} credentials are required to edit this item.`,
                });
            }

            const authUser = await User.findOne({
                username: String(authUsername).trim().toLowerCase(),
            });

            if (
                !authUser ||
                !(await authUser.matchPassword(String(authPassword)))
            ) {
                return res.status(401).json({
                    success: false,
                    message: `Invalid ${roleLabel} username or password.`,
                });
            }

            if (!(await hasPermission(authUser.role, requiredPerm))) {
                return res.status(403).json({
                    success: false,
                    message: `Access denied! Provided credentials do not belong to an authorized ${roleLabel}.`,
                });
            }
        }

        // Validate unitPrice, minUnitPrice, maxUnitPrice limits
        const finalUnitPrice =
            updatePayload.unitPrice !== undefined
                ? Number(updatePayload.unitPrice)
                : Number(existingItem.unitPrice);
        const finalMin =
            updatePayload.minUnitPrice !== undefined
                ? Number(updatePayload.minUnitPrice)
                : existingItem.minUnitPrice !== undefined &&
                    existingItem.minUnitPrice !== null
                  ? Number(existingItem.minUnitPrice)
                  : undefined;
        const finalMax =
            updatePayload.maxUnitPrice !== undefined
                ? Number(updatePayload.maxUnitPrice)
                : existingItem.maxUnitPrice !== undefined &&
                    existingItem.maxUnitPrice !== null
                  ? Number(existingItem.maxUnitPrice)
                  : undefined;

        if (
            finalMin !== undefined &&
            finalMax !== undefined &&
            Number.isFinite(finalMin) &&
            Number.isFinite(finalMax)
        ) {
            if (finalMin < 0 || finalMax <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Price limits must be greater than zero.",
                });
            }
            if (finalMin > finalMax) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Min Unit Price cannot be greater than Max Unit Price.",
                });
            }
            if (finalUnitPrice < finalMin || finalUnitPrice > finalMax) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Default Unit Price must be between Min Unit Price and Max Unit Price.",
                });
            }
        }

        const updatedItem = await Item.findByIdAndUpdate(id, updatePayload, {
            returnDocument: "after",
            runValidators: true,
        });

        res.status(200).json({
            success: true,
            message: "Item updated successfully.",
            data: updatedItem,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

//DELETE
async function deleteSingleItemById(req, res) {
    try {
        const { id } = req.params;
        const { authUsername, authPassword } = req.body || {};
        const currentRole = req.user?.role;
        const canDeleteDirect = await hasPermission(
            currentRole,
            "deleteItemDirect",
        );

        if (canDeleteDirect) {
            if (!authPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Password is required to confirm deleting an item.",
                });
            }

            const selfUser = await User.findById(req.user._id);
            if (
                !selfUser ||
                !(await selfUser.matchPassword(String(authPassword)))
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid password.",
                });
            }
        } else {
            if (!authUsername || !authPassword) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Owner username and password are required to delete an item.",
                });
            }

            const ownerUser = await User.findOne({
                username: String(authUsername).trim().toLowerCase(),
            });

            if (
                !ownerUser ||
                !(await ownerUser.matchPassword(String(authPassword)))
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid Owner username or password.",
                });
            }

            if (!(await hasPermission(ownerUser.role, "deleteItemDirect"))) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! Only an authorized Owner can delete an item.",
                });
            }
        }

        const deletedItem = await Item.findByIdAndDelete(id);

        if (!deletedItem) {
            return res
                .status(404)
                .json({ success: false, message: "Item not found" });
        }

        res.status(200).json({
            success: true,
            message: "Item deleted successfully",
            data: deletedItem,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

// DAILY PRICING STATUS (Multi-user / Multi-device check keyed by computer's YYYY-MM-DD date)
async function getDailyPriceStatus(req, res) {
    try {
        const rawDate =
            typeof req.query.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(req.query.date.trim())
                ? req.query.date.trim()
                : getFallbackLocalDateStr();

        const log = await DailyPriceLog.findOne({ date: rawDate }).lean();

        return res.status(200).json({
            success: true,
            data: {
                date: rawDate,
                isDone: Boolean(log),
                log: log || null,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

async function markDailyPricesDone(req, res) {
    try {
        const rawDate =
            typeof req.body?.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(req.body.date.trim())
                ? req.body.date.trim()
                : getFallbackLocalDateStr();

        const log = await DailyPriceLog.findOneAndUpdate(
            { date: rawDate },
            {
                $set: {
                    date: rawDate,
                    status: "already_done",
                    updatedBy: req.user?._id || null,
                    updatedByName: getUserDisplayName(req.user),
                },
            },
            { upsert: true, returnDocument: "after" },
        );

        return res.status(200).json({
            success: true,
            message: "Daily prices marked as already updated.",
            data: log,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

// BULK UPDATE UNIT PRICES (Direct for Owner/Manager; Manager/Owner credentials for Cashier)
async function bulkUpdateItemPrices(req, res) {
    try {
        const { updates, authUsername, authPassword, date } = req.body || {};

        if (!Array.isArray(updates) || updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No item price changes provided.",
            });
        }

        const currentRole = req.user?.role;
        const canEditPriceDirect = await hasPermission(
            currentRole,
            "editItemUnitPriceDirect",
        );
        const canEditLimitsDirect = await hasPermission(
            currentRole,
            "editItemLimitsDirect",
        );
        const isOwner = canEditLimitsDirect;
        let authorizingUser = req.user;

        if (!canEditPriceDirect) {
            if (!authUsername || !authPassword) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Manager or Owner credentials are required to update item unit prices.",
                });
            }

            const authUser = await User.findOne({
                username: String(authUsername).trim().toLowerCase(),
            });

            if (
                !authUser ||
                !(await authUser.matchPassword(String(authPassword)))
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid Manager or Owner username or password.",
                });
            }

            if (
                !(await hasPermission(authUser.role, "editItemUnitPriceDirect"))
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! Provided credentials do not belong to an authorized Manager or Owner.",
                });
            }

            authorizingUser = authUser;
        }

        const itemIds = updates
            .map((u) => u._id)
            .filter((id) => mongoose.Types.ObjectId.isValid(id));

        if (itemIds.length !== updates.length) {
            return res.status(400).json({
                success: false,
                message: "One or more item IDs are invalid.",
            });
        }

        const existingItems = await Item.find({ _id: { $in: itemIds } }).lean();
        const existingMap = new Map(
            existingItems.map((it) => [String(it._id), it]),
        );

        const bulkOps = [];

        for (const entry of updates) {
            const existing = existingMap.get(String(entry._id));
            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: "One of the selected items no longer exists.",
                });
            }

            const nextUnitPrice =
                entry.unitPrice !== undefined
                    ? Math.round((Number(entry.unitPrice) + Number.EPSILON) * 100) /
                      100
                    : Number(existing.unitPrice);

            const hasExistingMin =
                typeof existing.minUnitPrice === "number" &&
                Number.isFinite(existing.minUnitPrice);
            const hasExistingMax =
                typeof existing.maxUnitPrice === "number" &&
                Number.isFinite(existing.maxUnitPrice);

            let nextMin = hasExistingMin ? Number(existing.minUnitPrice) : 0;
            let nextMax = hasExistingMax
                ? Number(existing.maxUnitPrice)
                : undefined;

            if (isOwner) {
                if (entry.minUnitPrice !== undefined) {
                    nextMin =
                        Math.round(
                            (Number(entry.minUnitPrice) + Number.EPSILON) * 100,
                        ) / 100;
                }
                if (entry.maxUnitPrice !== undefined) {
                    nextMax =
                        Math.round(
                            (Number(entry.maxUnitPrice) + Number.EPSILON) * 100,
                        ) / 100;
                }
            } else {
                const triedMinChange =
                    entry.minUnitPrice !== undefined &&
                    Number(entry.minUnitPrice) !== nextMin;
                const triedMaxChange =
                    entry.maxUnitPrice !== undefined &&
                    nextMax !== undefined &&
                    Number(entry.maxUnitPrice) !== nextMax;
                if (triedMinChange || triedMaxChange) {
                    return res.status(403).json({
                        success: false,
                        message:
                            "Only an Owner can modify Min or Max Unit Price limits.",
                    });
                }
            }

            if (!Number.isFinite(nextUnitPrice) || nextUnitPrice <= 0) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid unit price for "${existing.name}".`,
                });
            }

            if (nextMax !== undefined && Number.isFinite(nextMax)) {
                if (!Number.isFinite(nextMin) || nextMin < 0 || nextMax <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid price limits for "${existing.name}".`,
                    });
                }
                if (nextMin > nextMax) {
                    return res.status(400).json({
                        success: false,
                        message: `Min Unit Price cannot exceed Max Unit Price for "${existing.name}".`,
                    });
                }
                if (nextUnitPrice < nextMin || nextUnitPrice > nextMax) {
                    return res.status(400).json({
                        success: false,
                        message: `Unit Price for "${existing.name}" must be between ${nextMin.toFixed(2)} and ${nextMax.toFixed(2)}.`,
                    });
                }
            }

            const setFields = {
                unitPrice: nextUnitPrice,
                updatedAt: new Date(),
            };
            if (isOwner) {
                setFields.minUnitPrice = nextMin;
                if (nextMax !== undefined && Number.isFinite(nextMax)) {
                    setFields.maxUnitPrice = nextMax;
                }
            }

            bulkOps.push({
                updateOne: {
                    filter: { _id: existing._id },
                    update: { $set: setFields },
                },
            });
        }

        await Item.bulkWrite(bulkOps);

        const targetDate =
            typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
                ? date.trim()
                : getFallbackLocalDateStr();

        await DailyPriceLog.findOneAndUpdate(
            { date: targetDate },
            {
                $set: {
                    date: targetDate,
                    status: "updated",
                    updatedBy: authorizingUser?._id || req.user?._id || null,
                    updatedByName: getUserDisplayName(authorizingUser),
                    itemsUpdatedCount: bulkOps.length,
                },
            },
            { upsert: true, returnDocument: "after" },
        );

        const refreshedItems = await Item.find().sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            message: `Updated ${bulkOps.length} item ${bulkOps.length === 1 ? "price" : "prices"} successfully.`,
            updatedCount: bulkOps.length,
            data: refreshedItems,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

// UPDATE CREDIT-PURCHASABLE ITEMS CONFIG (Owner only)
async function updateCreditConfig(req, res) {
    try {
        const { creditItemIds } = req.body || {};
        if (!Array.isArray(creditItemIds)) {
            return res.status(400).json({
                success: false,
                message: "creditItemIds must be an array.",
            });
        }

        const validIds = creditItemIds
            .map((id) => String(id).trim())
            .filter((id) => mongoose.Types.ObjectId.isValid(id))
            .map((id) => new mongoose.Types.ObjectId(id));

        await Promise.all([
            Item.updateMany(
                { _id: { $in: validIds } },
                { $set: { isCreditPurchasable: true } },
            ),
            Item.updateMany(
                { _id: { $nin: validIds } },
                { $set: { isCreditPurchasable: false } },
            ),
            RolePermission.findOneAndUpdate(
                { key: "default" },
                { $set: { creditItemsInitialized: true } },
                { upsert: true },
            ),
        ]);

        const refreshedItems = await Item.find().sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            message: `Credit purchase items updated (${validIds.length} enabled).`,
            data: refreshedItems,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    createSingleItem,
    getAllItems,
    getMultipleItemsPaginated,
    getSingleItemById,
    updateSingleItembyId,
    deleteSingleItemById,
    getDailyPriceStatus,
    markDailyPricesDone,
    bulkUpdateItemPrices,
    updateCreditConfig,
};
