const router = require("express").Router();
const {
    getProcurementReportSummary,
} = require("../controllers/report.controller");
const { protect } = require("../middlewares/auth.middleware");
const { requirePermission } = require("../services/permissionService");

router.get(
    "/summary",
    protect,
    requirePermission("viewReports"),
    getProcurementReportSummary,
);

module.exports = router;
