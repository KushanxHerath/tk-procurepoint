const User = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

//CREATE
async function loginUser(req, res) {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });

    if (user && (await user.matchPassword(password))) {
      const token = jwt.sign(
        { id: user._id, role: user.role }, //payload
        process.env.JWT_SECRET, // secret key
        { expiresIn: "30d" }, // Token validity period
      );

      res.status(200).json({
        success: true,
        message: "Login success!",
        result: {
          token: token, // මෙන්න මේ ටෝකන් එක තමයි Frontend එකට යන්නේ
          user: {
            id: user._id,
            username: user.username,
            role: user.role,
          },
        },
      });
    } else {
      res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function createSingleUser(req, res, next) {
  try {
    const newUser = await User.create(req.body);
    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: newUser,
    });
  } catch (error) {
    // res.status(500) එකට කලින් next(error) දෙන්න
    next(error);
  }
}

//READ
async function getAllUsers(req, res) {
  try {
    const users = await User.find().select("-password");

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getSingleUserbyId(req, res) {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId).select("-password");

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

//UPDATE
async function updateSingleUserById(req, res) {
  try {
    const userId = req.params.id;
    const { password, ...updateData } = req.body;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }, // new: true: update wuna user wa return karanawa
    ).select("-password"); // Password eka return karanne nathuwa

    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

//DELETE
async function deleteSingleUserById(req, res) {
  try {
    const { id } = req.params;

    const deletedUser = await User.findByIdAndDelete(id);

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User removed successfully",
      data: deletedUser,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  loginUser,
  createSingleUser,
  getAllUsers,
  getSingleUserbyId,
  updateSingleUserById,
  deleteSingleUserById,
};
