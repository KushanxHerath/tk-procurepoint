const mongoose = require("mongoose");

const dailyPriceLogSchema = new mongoose.Schema(
    {
        /** Calendar date in YYYY-MM-DD (taken from the computer's local clock) */
        date: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["updated", "already_done"],
            required: true,
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        updatedByName: {
            type: String,
            default: "",
            trim: true,
        },
        itemsUpdatedCount: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model("DailyPriceLog", dailyPriceLogSchema);
