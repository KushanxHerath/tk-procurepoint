const router = require("express").Router();
const { deleteSingleItemById } = require("../controllers/item.controller");
const {
  loginUser,
  createSingleUser,
  getAllUsers,
  getSingleUserbyId,
  updateSingleUserById,
  deleteSingleUserById,
} = require("../controllers/user.controller");

//CREATE
router.post("/login", loginUser);
router.post("/", createSingleUser);

//READ
router.get("/", getAllUsers);
router.get("/:id", getSingleUserbyId);

//UPDATE
router.patch("/:id", updateSingleUserById);

//DELETE
router.delete("/:id", deleteSingleItemById);
