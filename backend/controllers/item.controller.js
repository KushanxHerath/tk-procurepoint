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

        const currentRole = req.user?.role;

        if (currentRole === "Owner") {
            // Owner can edit both name and unitPrice directly
        } else if (currentRole === "Manager") {
            if (isNameChanged) {
                if (!authUsername || !authPassword) {
                    return res.status(401).json({
                        success: false,
                        message:
                            "Owner credentials are required to change the name of an item.",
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
                        message: "Invalid Owner username or password.",
                    });
                }

                if (authUser.role !== "Owner") {
                    return res.status(403).json({
                        success: false,
                        message:
                            "Access denied! Only an Owner can authorize changing an item's name.",
                    });
                }
            }
        } else {
            // Cashier
            const allowedRoles = isNameChanged
                ? ["Owner"]
                : ["Manager", "Owner"];
            const roleLabel = isNameChanged ? "Owner" : "Manager or Owner";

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
                username: String(authUsername).trim(),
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
