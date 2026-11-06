/** @type {import('mongoose').Model} */
const Supplier = require("../models/supplier.model");

//CREATE
async function createSingleSupplier(req, res) {
    try {
        const newSupplier = await Supplier.create(req.body);

        res.status(201).json({
            success: true,
            message: "New Supplier created successfully.",
            data: newSupplier,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

//READ
async function getAllSuppliers(req, res) {
    try {
        const suppliers = await Supplier.find().sort({ name: 1 });
        const totalSuppliers = await Supplier.countDocuments();

        res.status(200).json({
            success: true,
            message: "All suppliers fetched successfully.",
            totalSuppliers,
            data: suppliers,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getMultipleSuppliersPaginated(req, res) {
    try {
        const limit = parseInt(req.query.limit) || 15;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const suppliers = await Supplier.find()
            .sort({ name: 1 })
            .skip(skip)
            .limit(limit);

        const totalSuppliers = await Supplier.countDocuments();

        res.status(200).json({
            success: true,
            message: "Multiple suppliers fetched successfully.",
            totalSuppliers,
            page,
            limit,
            data: suppliers,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

const mongoose = require("mongoose"); // මූඩියුල් එක උඩින් require කරගන්න

async function getSingleSupplierByIdOrName(req, res) {
    try {
        const { identifier } = req.params;

        // 1. identifier එක ObjectId එකක් ද කියලා චෙක් කරන්න
        const isObjectId = mongoose.Types.ObjectId.isValid(identifier);

        const query = {
            $or: [
                // 2. ObjectId එකක් නම් විතරක් _id එකට දාන්න
                ...(isObjectId ? [{ _id: identifier }] : []),
                // name එක හැමවෙලේම check කරන්න
                { name: identifier },
            ],
        };

        const supplier = await Supplier.findOne(query);

        if (!supplier) {
            return res
                .status(404)
                .json({ success: false, message: "Supplier not found" });
        }

        res.status(200).json({
            success: true,
            message: "Supplier fetched successfully",
            data: supplier,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

//UPDATE
async function updateSingleSupplierById(req, res) {
    try {
        const { id } = req.params;

        const updatedSuplier = await Supplier.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true,
        });

        if (!updatedSuplier) {
            return res
                .status(404)
                .json({ success: false, message: "Supplier not found" });
        }

        res.status(200).json({
            success: true,
            message: "Supplier updated successfully",
            data: updatedSuplier,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

//DELETE
async function deleteSingleSupplierById(req, res) {
    try {
        const { id } = req.params;

        const deletedSupplier = await Supplier.findByIdAndDelete(id);

        if (!deletedSupplier) {
            return res
                .status(404)
                .json({ success: false, message: "Supplier not found" });
        }

        res.status(200).json({
            success: true,
            message: "Supplier deleted successfully",
            data: deletedSupplier,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    createSingleSupplier,
    getAllSuppliers,
    getMultipleSuppliersPaginated,
    getSingleSupplierByIdOrName,
    updateSingleSupplierById,
    deleteSingleSupplierById,
};
