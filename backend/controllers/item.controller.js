const Counter = require("../models/counter.model");
const Item = require("../models/item.model");
const User = require("../models/user.model");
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

        if (currentRole !== "Owner" && isNameChanged) {
            return res.status(403).json({
                success: false,
                message: "Only an Owner can edit an item's name.",
            });
        }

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
        } else if (currentRole === "Manager") {
            if (isMinMaxChanged) {
                if (!authUsername || !authPassword) {
                    return res.status(401).json({
                        success: false,
                        message:
                            "Owner credentials are required to update Min or Max Unit Price.",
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
                        message: "Invalid Owner username or password.",
                    });
                }

                if (authUser.role !== "Owner") {
                    return res.status(403).json({
                        success: false,
                        message:
                            "Access denied! Only an Owner can authorize updating Min or Max Unit Price.",
                    });
                }
            }
        } else {
            // Cashier
            const allowedRoles = isMinMaxChanged
                ? ["Owner"]
                : ["Manager", "Owner"];
            const roleLabel = isMinMaxChanged ? "Owner" : "Manager or Owner";

            if (!authUsername || !authPassword) {
                return res.status(401).json({
                    success: false,
                    message: `${roleLabel} credentials are required to edit this item.`,
                });
            }

            const authUser = await User.findOne({
                username: String(authUsername).trim(),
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

            if (!allowedRoles.includes(authUser.role)) {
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

        if (currentRole === "Owner") {
            if (!authPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Owner password is required to delete an item.",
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

            if (ownerUser.role !== "Owner") {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! Only an Owner can authorize deleting an item.",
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

module.exports = {
    createSingleItem,
    getAllItems,
    getMultipleItemsPaginated,
    getSingleItemById,
    updateSingleItembyId,
    deleteSingleItemById,
};
