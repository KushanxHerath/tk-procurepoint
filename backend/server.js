const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const cors = require("cors");

const app = express();
require("dotenv").config();

const counterRouter = require("./routes/counter.router");
const itemRouter = require("./routes/item.router");
const transactionRouter = require("./routes/transaction.router");
const userRouter = require("./routes/user.router");
const supplierRouter = require("./routes/supplier.router");
const billRouter = require("./routes/bill.router");
const creditBillRouter = require("./routes/creditBill.router");
const configRouter = require("./routes/config.router");
const qzRouter = require("./routes/qz.router");
const reportRouter = require("./routes/report.router");
const { ensureParametricItemsSeeded } = require("./constants/parametricItems");
const {
    ensurePermissionsAndCreditItemsSeeded,
} = require("./services/permissionService");

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api/counters", counterRouter);
app.use("/api/items", itemRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/users", userRouter);
app.use("/api/suppliers", supplierRouter);
app.use("/api/bills", billRouter);
app.use("/api/credit-bills", creditBillRouter);
app.use("/api/config", configRouter);
app.use("/api/qz", qzRouter);
app.use("/api/reports", reportRouter);

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully");

        await ensureParametricItemsSeeded();
        await ensurePermissionsAndCreditItemsSeeded();

        app.listen(PORT, () => {
            console.log(`Server listening on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}

startServer();
