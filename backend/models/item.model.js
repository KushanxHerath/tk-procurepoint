const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    code: {
      type: Number,
      unique: true,
      required: [true, "Code of the item is required."],
    },
    name: {
      type: String,
      unique: true,
      required: [true, "Name of the item is required."],
      trim: true,
    },
    type: {
      type: String,
      enum: ["Flat-Rate", "Parametric"],
      required: [true, "Type of the item is required."],
    },
    unitPrice: {
      type: Number,
      required: [true, "Unit Price of the item is required."],
      min: [0, "Unit price cannot be negative."],
    },
    formula: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Item", itemSchema);
