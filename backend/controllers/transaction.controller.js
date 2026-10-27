/** @type {import('mongoose').Model} */
const Transaction = require("../models/transaction.model");
const Counter = require("../models/counter.model");
const mongoose = require("mongoose");

//CREATE
async function createSingleTransaction(req, res) {
  try {
    const nextBillNo = await Counter.findOneAndUpdate(
      { name: "billNo" },
      { $inc: { value: 1 } },
      { returnDocument: "after", upsert: true },
    );

    const formattedBillNo = nextBillNo.value.toString().padStart(6, "0");

    const newBill = await Transaction.create({
      billNo: formattedBillNo, // ඔයාට ඕන නම් මෙතනට formatted එක දාන්න
      ...req.body,
    });

    return res.status(200).json({
      success: true,
      message: "New Bill created successfully",
      data: newBill,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

//READ
async function getMultipleTransactionsPaginated(req, res) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const skip = (page - 1) * limit;

    const [bills, totalBills] = await Promise.all([
      Transaction.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Transaction.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Multiple Bills fetched successfully",
      page,
      limit,
      totalBills,
      data: bills,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getSingleBillByBillNo(req, res) {
  const { billNo } = req.params;

  const bill = await Transaction.findOne({ billNo: billNo });

  if (!bill) {
    return res.status(404).json({ success: false, message: "Bill not found" });
  }

  return res
    .status(200)
    .json({ success: true, message: "Bill fetched successfully", data: bill });
}

//UPDATE
async function updateSingleBillByBillNo(req, res) {
  try {
    const { billNo } = req.params;

    const thingsToUpdate = req.body;

    if (thingsToUpdate.billNo) {
      delete thingsToUpdate.billNo;
    }

    const updatedBill = await Transaction.findOneAndUpdate(
      { billNo: billNo },
      thingsToUpdate,
      { new: true, runValidators: true },
    );

    if (!updatedBill) {
      return res
        .status(404)
        .json({ success: false, message: "Bill not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Bill updated successfully",
      data: updatedBill,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

//DELETE
async function deleteSingleBillByBillNo(req, res) {
  try {
    const { billNo } = req.params;

    const deletedBill = await Transaction.findOneAndDelete({ billNo: billNo });

    if (!deletedBill) {
      return res
        .status(404)
        .json({ success: false, message: "Bill not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Bill deleted successfully",
      data: deletedBill,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  createSingleTransaction,
  getMultipleTransactionsPaginated,
  getSingleBillByBillNo,
  updateSingleBillByBillNo,
  deleteSingleBillByBillNo,
};
