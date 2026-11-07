const router = require("express").Router();
const {
    createSingleSupplier,
    getMultipleSuppliersPaginated,
    getSingleSupplierByIdOrName,
    updateSingleSupplierById,
    deleteSingleSupplierById,
    getAllSuppliers,
} = require("../controllers/supplier.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post("/", protect, authorize("Manager", "Owner"), createSingleSupplier);

//READ
router.get(
    "/",
    protect,
    authorize("Cashier", "Manager", "Owner"),
    getMultipleSuppliersPaginated,
);
router.get(
    "/all",
    protect,
    authorize("Cashier", "Manager", "Owner"),
    getAllSuppliers,
);
router.get(
    "/:identifier",
    protect,
    authorize("Cashier", "Manager", "Owner"),
    getSingleSupplierByIdOrName,
);

//UPDATE
router.patch(
    "/:id",
    protect,
    authorize("Manager", "Owner"),
    updateSingleSupplierById,
);

//DELETE
router.delete("/:id", protect, authorize("Owner"), deleteSingleSupplierById);

module.exports = router;
