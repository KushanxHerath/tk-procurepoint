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
    minUnitPrice: {
      type: Number,
      required: [true, "Minimum Unit Price of the item is required."],
      min: [0, "Minimum unit price cannot be negative."],
      default: 0,
    },
    maxUnitPrice: {
      type: Number,
      required: [true, "Maximum Unit Price of the item is required."],
      min: [0, "Maximum unit price cannot be negative."],
    },
    formula: {
      type: String,
      default: null,
    },
    parametricKey: {
      type: String,
      enum: [null, "RUBBER_LATEX"],
      default: null,
    },
    parametricConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isCreditPurchasable: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Item", itemSchema);
