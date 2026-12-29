const mongoose = require("mongoose");
const Bill = require("./bill.model");

const creditBillSchema = new mongoose.Schema(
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
            type: [Bill.billRowSchema],
            required: true,
            validate: {
                validator: function (rows) {
                    return rows.length > 0;
                },
                message: "A credit bill must contain at least one bill row.",
            },
        },

        purchaseType: {
            type: String,
            enum: ["Credit"],
            default: "Credit",
        },

        issuedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        issuedByName: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
        collection: "creditbills",
    },
);

creditBillSchema.index({ createdAt: -1 });
creditBillSchema.index({ supplier_id: 1, createdAt: -1 });
creditBillSchema.index({ "billRows.item_id": 1 });

const CreditBill = mongoose.model("CreditBill", creditBillSchema);

module.exports = CreditBill;
