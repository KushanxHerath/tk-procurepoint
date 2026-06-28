const router = require("express").Router();
const {
  loginUser,
  createSingleUser,
  getAllUsers,
  getSingleUserbyId,
  updateSingleUserById,
  deleteSingleUserById,
} = require("../controllers/user.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

//CREATE
router.post("/login", loginUser);
router.post("/", protect, authorize("Owner"), createSingleUser);

//READ
router.get("/", getAllUsers);
router.get("/:id", getSingleUserbyId);

//UPDATE
router.patch("/:id", protect, authorize("Owner"), updateSingleUserById);

//DELETE
router.delete("/:id",protect, authorize("Owner"), deleteSingleUserById);

module.exports = router;