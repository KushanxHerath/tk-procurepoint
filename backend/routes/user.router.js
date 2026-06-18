const router = require("express").Router();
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
router.delete("/:id", deleteSingleUserById);

module.exports = router;