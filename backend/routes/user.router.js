const router = require("express").Router();
const {
  loginUser,
  createSingleUser,
  getCurrentUserProfile,
  getAllUsers,
  getSingleUserbyId,
  updateOwnProfile,
  changeOwnPassword,
  updateSingleUserById,
  deleteSingleUserById,
} = require("../controllers/user.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");

// AUTH & SELF PROFILE
router.post("/login", loginUser);
router.get("/me", protect, getCurrentUserProfile);
router.patch("/profile", protect, updateOwnProfile);
router.patch("/change-password", protect, changeOwnPassword);

// ADMIN MANAGEMENT (Owner only)
router.post("/", protect, authorize("Owner"), createSingleUser);
// router.post("/", createSingleUser);
router.get("/", protect, authorize("Owner"), getAllUsers);
router.get("/:id", protect, authorize("Owner"), getSingleUserbyId);
router.patch("/:id", protect, authorize("Owner"), updateSingleUserById);
router.delete("/:id", protect, authorize("Owner"), deleteSingleUserById);

module.exports = router;
