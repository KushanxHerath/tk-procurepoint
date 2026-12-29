const mongoose = require("mongoose");

const rolePermissionSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            default: "default",
        },
        roles: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
        },
        creditItemsInitialized: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
        collection: "rolepermissions",
    },
);

const RolePermission = mongoose.model("RolePermission", rolePermissionSchema);

module.exports = RolePermission;
