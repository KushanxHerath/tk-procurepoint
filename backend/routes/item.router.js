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
} = require("../controllers/item.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post("/", protect, authorize("Owner"), createSingleItem);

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
  authorize("Cashier", "Manager", "Owner"),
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
