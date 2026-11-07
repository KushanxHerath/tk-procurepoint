const express = require("express");
const {
    createSingleBill,
    readMultipleBillsPaginated,
    readSingleBillById,
} = require("../controllers/bill.controller");
const router = express.Router();
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post(
    "/",
    protect,
    authorize("Cashier", "Manager", "Owner"),
    createSingleBill,
);

//READ
router.get("/", protect, authorize("Owner"), readMultipleBillsPaginated);
router.get("/:id", protect, authorize("Owner"), readSingleBillById);

module.exports = router;
