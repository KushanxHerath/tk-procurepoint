const router = require("express").Router();

const {
  createSingleTransaction,
  getMultipleTransactionsPaginated,
  getSingleBillByBillNo,
  updateSingleBillByBillNo,
  deleteSingleBillByBillNo,
} = require("../controllers/transaction.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post("/", protect, authorize("Cashier", "Manager", "Owner"),createSingleTransaction);

//GET
router.get("/", protect, authorize("Cashier", "Manager", "Owner"), getMultipleTransactionsPaginated);
router.get("/:billNo", protect, authorize("Cashier", "Manager", "Owner"), getSingleBillByBillNo);

//UPDATE
router.patch("/:billNo", protect, authorize("Owner") ,updateSingleBillByBillNo);

//DELETE
router.delete("/:billNo", protect, authorize("Owner"), deleteSingleBillByBillNo);

module.exports = router;
