const express = require("express");
const router = express.Router();
const {
  createSingleItem,
  getMultipleItemsPaginated,
  getSingleItemById,
  updateSingleItembyId,
  deleteSingleItemById,
  getAllItems,
} = require("../controllers/item.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post("/", protect, authorize("Manager", "Owner"), createSingleItem);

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
