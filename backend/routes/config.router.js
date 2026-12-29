const router = require("express").Router();
const {
    getPermissions,
    savePermissions,
} = require("../controllers/config.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

router.get("/permissions", protect, getPermissions);
router.put("/permissions", protect, authorize("Owner"), savePermissions);

module.exports = router;
