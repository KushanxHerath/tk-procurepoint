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
const supplierRouter = require("./routes/supplier.router")

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api/counters", counterRouter);
app.use("/api/items", itemRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/users", userRouter);
app.use("/api/suppliers", supplierRouter)

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => console.log("MongoDB connection error:", err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server initiated succesfully on port ${PORT}`),
);
