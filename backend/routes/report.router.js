const router = require("express").Router();
const {
    getProcurementReportSummary,
} = require("../controllers/report.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

router.get(
    "/summary",
    protect,
    authorize("Owner"),
    getProcurementReportSummary,
);

module.exports = router;
