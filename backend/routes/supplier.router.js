const router = require("express").Router();
const {
    createSingleSupplier,
    getMultipleSuppliersPaginated,
    getSingleSupplierByIdOrName,
    updateSingleSupplierById,
    deleteSingleSupplierById,
    getAllSuppliers,
} = require("../controllers/supplier.controller");
const { protect } = require("../middlewares/auth.middleware");
const { requirePermission } = require("../services/permissionService");

//CREATE
router.post("/", protect, requirePermission("addSupplier"), createSingleSupplier);

//READ
router.get(
    "/",
    protect,
    getMultipleSuppliersPaginated,
);
router.get(
    "/all",
    protect,
    getAllSuppliers,
);
router.get(
    "/:identifier",
    protect,
    getSingleSupplierByIdOrName,
);

//UPDATE
router.patch(
    "/:id",
    protect,
    requirePermission("editSupplier"),
    updateSingleSupplierById,
);

//DELETE
router.delete(
    "/:id",
    protect,
    requirePermission("deleteSupplier"),
    deleteSingleSupplierById,
);

module.exports = router;
