const express = require("express");
const router = express.Router();
const {
  createSingleItem,
  getMultipleItemsPaginated,
  getSingleItemById,
  updateSingleItembyId,
  deleteSingleItemById,
} = require("../controllers/item.controller");

//CREATE
router.post("/", createSingleItem);

//READ
router.get("/:id", getSingleItemById);
router.get("/", getMultipleItemsPaginated);

//UPDATE
router.patch("/:id", updateSingleItembyId);

//DELETE
router.delete("/:id", deleteSingleItemById);

module.exports = router;
