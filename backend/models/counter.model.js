const mongoose = require("mongoose");

const counterSchema = mongoose.Schema({
  _id: {
    type: String,
    required: true,
    unique: true,
  },
  value: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model("Counter", counterSchema);
