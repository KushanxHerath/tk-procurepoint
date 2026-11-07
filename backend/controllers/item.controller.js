const Counter = require("../models/counter.model");
const Item = require("../models/item.model");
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

        const updatedItem = await Item.findByIdAndUpdate(id, req.body, {
            returnDocument: "after",
            runValidators: true,
        });

        if (!updatedItem) {
            return res
                .status(404)
                .json({ success: false, message: "Item not found." });
        }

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
