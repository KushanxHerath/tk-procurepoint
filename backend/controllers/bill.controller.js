const Bill = require("../models/bill.model");

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */

//CREATE
async function createSingleBill(req, res) {
    try {
        console.log("bill");
        const newBill = await Bill.create({ ...req.body });

        return res.status(201).json({
            success: true,
            meessage: "Invoice created successfully.",
            data: newBill,
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

//READ
async function readMultipleBillsPaginated(req, res) {
    try {
        const limit = parseInt(req.query.limit) || 15;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const [bills, billsCount] = await Promise.all([
            Bill.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
            Bill.countDocuments(),
        ]);

        res.status(200).json({
            success: true,
            message: "Invoices fetched successfully.",
            page,
            limit,
            count: billsCount,
            data: bills,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function readSingleBillById(req, res) {
    try {
        const { id } = req.params;
        const bill = await Bill.findById(id);

        if (!bill) {
            return res
                .status(404)
                .json({ success: false, message: "Invoice not found." });
        }

        res.status(200).json({
            success: true,
            message: "Invoice fetched succesfully.",
            data: bill,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    createSingleBill,
    readMultipleBillsPaginated,
    readSingleBillById,
};
