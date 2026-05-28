const router = require("express").Router();

const {
  createSingleTransaction,
  getMultipleTransactionsPaginated,
  getSingleBillByBillNo,
  updateSingleBillByBillNo,
  deleteSingleBillByBillNo,
} = require("../controllers/transaction.controller");

//CREATE
router.post("/", createSingleTransaction);

//GET
router.get("/", getMultipleTransactionsPaginated);
router.get("/:billNo", getSingleBillByBillNo);

//UPDATE
router.patch("/:billNo", updateSingleBillByBillNo);

//DELETE
router.delete("/:billNo", deleteSingleBillByBillNo);

module.exports = router;
