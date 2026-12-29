const router = require("express").Router();
const {
    getQzCertificate,
    signQzPayload,
    preparePdfSaveFilename,
} = require("../controllers/qz.controller");

router.get("/certificate", getQzCertificate);
router.post("/sign", signQzPayload);
router.post("/prepare-pdf-filename", preparePdfSaveFilename);

module.exports = router;
