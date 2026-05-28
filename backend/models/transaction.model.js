const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    billNo: {
      type: String,
      required: [true, "Bill Number is required"],
      unique: true,
      index: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    billItems: [
      {
        itemId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Item",
        },
        quantity: {
          type: Number,
          required: [true, "Quantity of an item is missing"],
        },
        unitPrice: {
          type: Number,
          required: [true, "Unit price of an item is missing"],
        },
        mentionedPrice: {
          type: Number,
          required: [true, "Mentioned price is needed"],
        },
        lineTotal: {
          type: Number,
          required: [true, "Total price of an item is missing"],
        },
      },
    ],
    billTotal: {
      type: Number,
      required: [true, "Total of the bill is required"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Transaction", transactionSchema);
