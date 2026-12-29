const router = require("express").Router();
const {
    createCreditBill,
    readMultipleCreditBillsPaginated,
    settleCreditBill,
    settleMultipleCreditBills,
} = require("../controllers/creditBill.controller");
const { protect } = require("../middlewares/auth.middleware");
const { requirePermission } = require("../services/permissionService");

router.post("/", protect, createCreditBill);

router.get(
    "/",
    protect,
    requirePermission("viewCreditPurchases"),
    readMultipleCreditBillsPaginated,
);

router.post("/settle-multiple", protect, settleMultipleCreditBills);
router.post("/:id/settle", protect, settleCreditBill);

module.exports = router;
