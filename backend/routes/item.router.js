const express = require("express");
const router = express.Router();
const {
  createSingleItem,
  getMultipleItemsPaginated,
  getSingleItemById,
  updateSingleItembyId,
  deleteSingleItemById,
  getAllItems,
  getDailyPriceStatus,
  markDailyPricesDone,
  bulkUpdateItemPrices,
  updateCreditConfig,
} = require("../controllers/item.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");
const { requirePermission } = require("../services/permissionService");

//CREATE
router.post("/", protect, requirePermission("addItem"), createSingleItem);

//CREDIT ITEMS CONFIGURATION (Owner only)
router.patch(
  "/credit-config",
  protect,
  authorize("Owner"),
  updateCreditConfig,
);

//DAILY PRICING STATUS & BULK PRICE UPDATES (must come before /:id routes)
router.get(
  "/daily-price-status",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  getDailyPriceStatus,
);
router.post(
  "/daily-price-status/mark-done",
  protect,
  requirePermission("markDailyPricesDone"),
  markDailyPricesDone,
);
router.patch(
  "/bulk-prices",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  bulkUpdateItemPrices,
);

//READ
router.get(
  "/",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  getMultipleItemsPaginated,
);
router.get(
  "/all",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  getAllItems,
);

router.get(
  "/:id",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  getSingleItemById,
);

//UPDATE
router.patch(
  "/:id",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  updateSingleItembyId,
);

//DELETE
router.delete(
  "/:id",
  protect,
  authorize("Cashier", "Manager", "Owner"),
  deleteSingleItemById,
);

module.exports = router;
