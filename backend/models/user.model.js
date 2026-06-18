const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["Cashier", "Manager", "Owner"],
      required: [true, "User Role is required"],
    },
  },
  { timestamps: true },
);
// next argument එක අයින් කරන්න!
userSchema.pre("save", async function () {
  // 1. Password එක modify වෙලා නැත්නම් මොකුත් කරන්න එපා
  if (!this.isModified("password")) {
    return;
  }

  // 2. Hash කරන්න
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  
  // Mongoose Middleware වල async function එකක් නම්, 
  // return එකක් ඕනේ නැහැ, function එක ඉවර වුණාම එයා දන්නවා වැඩේ හරි කියලා.
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password; // password එක අනිවාර්යයෙන්ම මකනවා
  return user;
};

module.exports = mongoose.model("User", userSchema);
