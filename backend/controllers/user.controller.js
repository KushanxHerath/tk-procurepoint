const User = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const USERNAME_REGEX = /^[a-z0-9.-]+$/;

function getSriLankaDateStr(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getSecondsUntilSriLankaEndOfDay(now = new Date()) {
  const todayStr = getSriLankaDateStr(now);
  const endOfDay = new Date(`${todayStr}T23:59:59.999+05:30`);
  const diffSeconds = Math.floor((endOfDay.getTime() - now.getTime()) / 1000);
  if (!Number.isFinite(diffSeconds)) return 86400;
  return Math.max(60, Math.min(86400, diffSeconds));
}

function serializeUser(user) {
  return {
    id: user._id,
    _id: user._id,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    username: user.username,
    role: user.role,
    avatar: user.avatar || "user.webp",
    memberSince: user.memberSince || user.createdAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// LOGIN
async function loginUser(req, res) {
  try {
    const rawUsername = String(req.body.username || "")
      .trim()
      .toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ username: rawUsername });

    if (user && (await user.matchPassword(String(password || "")))) {
      const now = new Date();
      const loginDate = getSriLankaDateStr(now);
      const expiresInSeconds = getSecondsUntilSriLankaEndOfDay(now);

      const token = jwt.sign(
        { id: user._id, role: user.role, loginDate },
        process.env.JWT_SECRET,
        { expiresIn: expiresInSeconds },
      );

      return res.status(200).json({
        success: true,
        message: "Login success!",
        result: {
          token,
          user: serializeUser(user),
        },
      });
    } else {
      return res
        .status(401)
        .json({ success: false, message: "Invalid username or password" });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// CREATE (Owner only - Manage Admins)
async function createSingleUser(req, res) {
  try {
    const firstName = String(req.body.firstName || "").trim();
    const lastName = String(req.body.lastName || "").trim();
    const username = String(req.body.username || "")
      .trim()
      .toLowerCase();
    const password = String(req.body.password || "");
    const role = req.body.role;
    const avatar = req.body.avatar || "user.webp";
    const memberSince = req.body.memberSince
      ? new Date(req.body.memberSince)
      : new Date();

    if (!firstName || !lastName) {
      return res.status(400).json({
        success: false,
        message: "First name and last name are required.",
      });
    }

    if (!username || !USERNAME_REGEX.test(username)) {
      return res.status(400).json({
        success: false,
        message:
          "Username can only contain lowercase letters (a-z), numbers (0-9), '-' and '.'.",
      });
    }

    if (!password || password.length < 4) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 4 characters long.",
      });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Username is already taken.",
      });
    }

    const newUser = await User.create({
      firstName,
      lastName,
      username,
      password,
      role,
      avatar,
      memberSince: isNaN(memberSince.getTime()) ? new Date() : memberSince,
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: serializeUser(newUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// READ
async function getCurrentUserProfile(req, res) {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }
    return res.status(200).json({
      success: true,
      data: serializeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAllUsers(req, res) {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: users.map(serializeUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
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

    return res.status(200).json({
      success: true,
      data: serializeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// UPDATE OWN PROFILE
async function updateOwnProfile(req, res) {
  try {
    const userId = req.user._id;
    const firstName =
      req.body.firstName !== undefined
        ? String(req.body.firstName).trim()
        : undefined;
    const lastName =
      req.body.lastName !== undefined
        ? String(req.body.lastName).trim()
        : undefined;
    const username =
      req.body.username !== undefined
        ? String(req.body.username).trim().toLowerCase()
        : undefined;
    const avatar =
      req.body.avatar !== undefined ? String(req.body.avatar).trim() : undefined;
    const memberSince =
      req.body.memberSince !== undefined
        ? new Date(req.body.memberSince)
        : undefined;

    if (firstName !== undefined && !firstName) {
      return res
        .status(400)
        .json({ success: false, message: "First name cannot be empty." });
    }

    if (lastName !== undefined && !lastName) {
      return res
        .status(400)
        .json({ success: false, message: "Last name cannot be empty." });
    }

    if (username !== undefined) {
      if (!username || !USERNAME_REGEX.test(username)) {
        return res.status(400).json({
          success: false,
          message:
            "Username can only contain lowercase letters (a-z), numbers (0-9), '-' and '.'.",
        });
      }

      const duplicate = await User.findOne({
        username,
        _id: { $ne: userId },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: "Username is already taken by another user.",
        });
      }
    }

    const updateFields = {};
    if (firstName !== undefined) updateFields.firstName = firstName;
    if (lastName !== undefined) updateFields.lastName = lastName;
    if (username !== undefined) updateFields.username = username;
    if (avatar !== undefined) updateFields.avatar = avatar;
    if (memberSince !== undefined && !isNaN(memberSince.getTime())) {
      updateFields.memberSince = memberSince;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateFields },
      { new: true, runValidators: true },
    ).select("-password");

    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: serializeUser(updatedUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// CHANGE OWN PASSWORD
async function changeOwnPassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required.",
      });
    }

    if (String(newPassword).length < 4) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 4 characters long.",
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    const isMatch = await user.matchPassword(String(currentPassword));
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(newPassword), salt);

    await User.findByIdAndUpdate(req.user._id, {
      $set: { password: hashedPassword },
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// UPDATE USER BY ID (Owner)
async function updateSingleUserById(req, res) {
  try {
    const userId = req.params.id;
    const { password, ...updateData } = req.body;

    if (updateData.username) {
      updateData.username = String(updateData.username).trim().toLowerCase();
      if (!USERNAME_REGEX.test(updateData.username)) {
        return res.status(400).json({
          success: false,
          message:
            "Username can only contain lowercase letters (a-z), numbers (0-9), '-' and '.'.",
        });
      }
    }

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true },
    ).select("-password");

    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: serializeUser(updatedUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// DELETE USER BY ID (Owner)
async function deleteSingleUserById(req, res) {
  try {
    const { id } = req.params;
    const { authPassword } = req.body || {};

    if (String(req.user._id) === String(id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own active account.",
      });
    }

    if (!authPassword) {
      return res.status(401).json({
        success: false,
        message: "Owner password is required to delete a user.",
      });
    }

    const ownerUser = await User.findById(req.user._id);
    if (
      !ownerUser ||
      !(await ownerUser.matchPassword(String(authPassword)))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid Owner password.",
      });
    }

    const deletedUser = await User.findByIdAndDelete(id);

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User removed successfully",
      data: serializeUser(deletedUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  loginUser,
  createSingleUser,
  getCurrentUserProfile,
  getAllUsers,
  getSingleUserbyId,
  updateOwnProfile,
  changeOwnPassword,
  updateSingleUserById,
  deleteSingleUserById,
};
