const mongoose = require("mongoose");

const supplierSchema = mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name of the supplier is required"],
        },
        contactNo: {
            type: String,
            validate: {
                validator: function (v) {
                    // Meken check karanawa length eka 10 da saha ewa digits (0-9) da kiyala
                    return /^\d{10}$/.test(v);
                },
                message: (props) =>
                    `${props.value} is not a valid 10-digit phone number!`,
            },
        },
    },
    { timestamps: true },
);

supplierSchema.index({ name: 1, contactNo: 1 }, { unique: true });

module.exports = mongoose.model("Supplier", supplierSchema);
