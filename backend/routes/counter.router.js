const router = require("express").Router();
const {
  createSingleCounter,
  deleteSingleCounterById,
} = require("../controllers/counter.controller");

//CREATE
router.post("/", createSingleCounter);

//DELETE
router.delete("/:id", deleteSingleCounterById);
