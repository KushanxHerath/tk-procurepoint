const express = require("express");
const {
    createSingleBill,
    readMultipleBillsPaginated,
    readSingleBillById,
    authorizePurchaseHistoryView,
} = require("../controllers/bill.controller");
const router = express.Router();
const {
    protect,
    authorizeOwnerOrPurchaseHistoryToken,
} = require("../middlewares/auth.middleware");
const { requirePermission } = require("../services/permissionService");

//CREATE
router.post(
    "/",
    protect,
    requirePermission("issueCashPurchase"),
    createSingleBill,
);

//AUTHORIZE VIEW (Manager/Cashier with Owner credentials)
router.post(
    "/authorize-view",
    protect,
    requirePermission("useAuthorizedPurchaseHistory"),
    authorizePurchaseHistoryView,
);

//READ
router.get(
    "/",
    protect,
    authorizeOwnerOrPurchaseHistoryToken,
    readMultipleBillsPaginated,
);
router.get("/:id", protect, readSingleBillById);

module.exports = router;
