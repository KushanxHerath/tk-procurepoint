const mongoose = require("mongoose");

// Embedded Parametric Snapshot Schema (e.g., Rubber Latex)
const parametricDataSchema = new mongoose.Schema(
    {
        parametricKey: {
            type: String,
            enum: ["RUBBER_LATEX"],
            required: true,
        },
        grossWeight: {
            type: Number,
            required: true,
            min: 0,
        },
        tareWeight: {
            type: Number,
            required: true,
            min: 0,
        },
        latexMass: {
            type: Number,
            required: true,
            min: 0,
        },
        metrolacReading: {
            type: Number,
            required: true,
        },
        drcFactor: {
            type: Number,
            required: true,
            min: 0,
        },
        totalDryMass: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    { _id: false },
);

// Bill Row Schema
const billRowSchema = new mongoose.Schema(
    {
        item_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            required: true,
        },

        itemName: {
            type: String,
            required: true,
            trim: true,
        },

        itemType: {
            type: String,
            enum: ["Flat-Rate", "Parametric"],
            default: "Flat-Rate",
        },

        qty: {
            type: Number,
            required: true,
            min: 0,
        },

        billedUPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        parametricData: {
            type: parametricDataSchema,
            default: undefined,
        },
    },
    { _id: false },
);

// Bill Schema
const billSchema = new mongoose.Schema(
    {
        billId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        supplier_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Supplier",
            required: true,
        },

        supplierName: {
            type: String,
            required: true,
            trim: true,
        },

        billRows: {
            type: [billRowSchema],
            required: true,
            validate: {
                validator: function (rows) {
                    return rows.length > 0;
                },
                message: "A bill must contain at least one bill row.",
            },
        },

        purchaseType: {
            type: String,
            enum: ["Cash", "Credit"],
            default: "Cash",
        },

        issuedAt: {
            type: Date,
            default: null,
        },

        settledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        settledByName: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    },
);

billSchema.index({ createdAt: -1 });
billSchema.index({ supplier_id: 1, createdAt: -1 });
billSchema.index({ supplierName: 1 });
billSchema.index({ purchaseType: 1, createdAt: -1 });

const Bill = mongoose.model("Bill", billSchema);

Bill.billRowSchema = billRowSchema;
module.exports = Bill;
