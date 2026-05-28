const router = require("express").Router();
const {
  createSingleSupplier,
  getMultipleSuppliersPaginated,
  getSingleSupplierByIdOrName,
  updateSingleSupplierById,
  deleteSingleSupplierById,
} = require("../controllers/supplier.controller");

//CREATE
router.post("/", createSingleSupplier);

//READ
router.get("/", getMultipleSuppliersPaginated);
router.get("/:identifier", getSingleSupplierByIdOrName);

//UPDATE
router.patch("/:id", updateSingleSupplierById);

//DELETE
router.delete("/:id", deleteSingleSupplierById);
