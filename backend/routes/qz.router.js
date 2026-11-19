const router = require("express").Router();
const {
    getQzCertificate,
    signQzPayload,
} = require("../controllers/qz.controller");

router.get("/certificate", getQzCertificate);
router.post("/sign", signQzPayload);

module.exports = router;
