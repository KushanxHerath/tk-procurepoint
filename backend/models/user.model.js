const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const USERNAME_REGEX = /^[a-z0-9.-]+$/;

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "First name is required."],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required."],
      trim: true,
    },
    username: {
      type: String,
      required: [true, "Username is required."],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: function (v) {
          return USERNAME_REGEX.test(v);
        },
        message:
          "Username can only contain lowercase letters (a-z), numbers (0-9), '-' and '.'.",
      },
    },
    password: {
      type: String,
      required: [true, "Password is required."],
    },
    role: {
      type: String,
      enum: ["Cashier", "Manager", "Owner"],
      required: [true, "User Role is required."],
    },
    avatar: {
      type: String,
      default: "user.webp",
      trim: true,
    },
    memberSince: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (this.username) {
    this.username = this.username.trim().toLowerCase();
  }

  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model("User", userSchema);
