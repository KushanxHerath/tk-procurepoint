const mongoose = require("mongoose");
const Bill = require("../models/bill.model");
const CreditBill = require("../models/creditBill.model");
const Supplier = require("../models/supplier.model");
const Item = require("../models/item.model");
const User = require("../models/user.model");
const {
    RUBBER_LATEX_KEY,
    computeRubberLatexMetrics,
    floor2,
    round2,
} = require("../constants/parametricItems");
const { hasPermission } = require("../services/permissionService");

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

function getUserDisplayName(user) {
    if (!user) return "";
    const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
    return full || user.username || "";
}

function parseSriLankaDateBoundary(dateStr, boundary) {
    if (!dateStr || typeof dateStr !== "string") return null;
    const trimmed = dateStr.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const timePart =
            boundary === "start"
                ? "T00:00:00.000+05:30"
                : "T23:59:59.999+05:30";
        const parsed = new Date(`${trimmed}${timePart}`);
        return isNaN(parsed.getTime()) ? null : parsed;
    }

    const fallback = new Date(trimmed);
    return isNaN(fallback.getTime()) ? null : fallback;
}

function getSortStage(sortKey) {
    switch (sortKey) {
        case "supplier_asc":
            return { supplierNameLower: 1, createdAt: -1, _id: -1 };
        case "supplier_desc":
            return { supplierNameLower: -1, createdAt: -1, _id: -1 };
        case "date_asc":
            return { createdAt: 1, _id: 1 };
        case "date_desc":
            return { createdAt: -1, _id: -1 };
        case "total_desc":
            return { total: -1, createdAt: -1, _id: -1 };
        case "total_asc":
            return { total: 1, createdAt: -1, _id: -1 };
        default:
            return { createdAt: -1, _id: -1 };
    }
}

// CREATE CREDIT PURCHASE (unpaid -> creditbills collection)
async function createCreditBill(req, res) {
    try {
        const { billId, supplier_id, supplierName, billRows } = req.body || {};

        if (!supplier_id || String(supplier_id) === UNKNOWN_SUPPLIER_ID) {
            return res.status(400).json({
                success: false,
                message:
                    "A valid Supplier must be selected for a Credit Purchase.",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(supplier_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid supplier ID.",
            });
        }

        if (!Array.isArray(billRows) || billRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Need at least one item in the invoice to proceed.",
            });
        }

        if (billRows.some((r) => !(Number(r.billedUPrice) > 0))) {
            return res.status(400).json({
                success: false,
                message: "Billed Unit Price can not be 0.00.",
            });
        }

        const [existingPaid, existingCredit] = await Promise.all([
            Bill.findOne({ billId }).select("_id").lean(),
            CreditBill.findOne({ billId }).select("_id").lean(),
        ]);
        if (existingPaid || existingCredit) {
            return res.status(409).json({
                success: false,
                message: `Invoice ID "${billId}" already exists.`,
            });
        }

        const itemIds = billRows
            .map((r) => r.item_id)
            .filter((id) => mongoose.Types.ObjectId.isValid(id));

        const itemsInDb = await Item.find({ _id: { $in: itemIds } })
            .select(
                "name type parametricKey parametricConfig minUnitPrice maxUnitPrice isCreditPurchasable",
            )
            .lean();
        const itemMap = new Map(
            itemsInDb.map((item) => [String(item._id), item]),
        );

        const processedRows = [];

        for (const row of billRows) {
            const dbItem = itemMap.get(String(row.item_id));
            if (!dbItem) {
                return res.status(400).json({
                    success: false,
                    message: "One or more selected items do not exist.",
                });
            }

            if (!dbItem.isCreditPurchasable) {
                return res.status(400).json({
                    success: false,
                    message: `"${dbItem.name}" cannot be purchased on credit.`,
                });
            }

            const price = round2(row.billedUPrice);
            const hasMin =
                typeof dbItem.minUnitPrice === "number" &&
                Number.isFinite(dbItem.minUnitPrice);
            const hasMax =
                typeof dbItem.maxUnitPrice === "number" &&
                Number.isFinite(dbItem.maxUnitPrice);

            if (
                (hasMin && price < dbItem.minUnitPrice) ||
                (hasMax && price > dbItem.maxUnitPrice)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Billed Unit Prices can not be outside the allowed item price limits.",
                });
            }

            if (
                dbItem.type === "Parametric" &&
                dbItem.parametricKey === RUBBER_LATEX_KEY
            ) {
                if (!row.parametricData) {
                    return res.status(400).json({
                        success: false,
                        message:
                            "Please enter Gross Weight, Tare Weight, and Metrolac Reading for Rubber Latex.",
                    });
                }

                const metrics = computeRubberLatexMetrics(
                    row.parametricData,
                    dbItem.parametricConfig?.drcTable,
                );

                if (metrics.error) {
                    return res.status(400).json({
                        success: false,
                        message: metrics.error,
                    });
                }

                processedRows.push({
                    item_id: row.item_id,
                    itemName: row.itemName || dbItem.name,
                    itemType: "Parametric",
                    qty: metrics.totalDryMass,
                    billedUPrice: price,
                    parametricData: metrics,
                });
            } else {
                const flooredQty = floor2(row.qty);
                if (!(flooredQty > 0)) {
                    return res.status(400).json({
                        success: false,
                        message: "Quantity can not be 0.00.",
                    });
                }

                processedRows.push({
                    item_id: row.item_id,
                    itemName: row.itemName || dbItem.name,
                    itemType: "Flat-Rate",
                    qty: flooredQty,
                    billedUPrice: price,
                });
            }
        }

        const newCreditBill = await CreditBill.create({
            billId,
            supplier_id,
            supplierName,
            billRows: processedRows,
            purchaseType: "Credit",
            issuedBy: req.user?._id || null,
            issuedByName: getUserDisplayName(req.user),
        });

        const obj = newCreditBill.toObject();
        return res.status(201).json({
            success: true,
            message: "Credit purchase issued successfully.",
            data: {
                ...obj,
                isPaid: false,
                issuedAt: obj.createdAt,
            },
        });
    } catch (error) {
        console.error("createCreditBill error:", error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
}

// READ UNPAID CREDIT BILLS PAGINATED (with Supplier, Date, Item(s) OR filter)
async function readMultipleCreditBillsPaginated(req, res) {
    try {
        const limit = Math.max(1, parseInt(req.query.limit, 10) || 25);
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const skip = (page - 1) * limit;

        const { supplierId, from, to, sort, itemIds } = req.query;

        const matchQuery = {};

        if (
            supplierId &&
            typeof supplierId === "string" &&
            supplierId.trim() !== "" &&
            supplierId !== "all"
        ) {
            if (!mongoose.Types.ObjectId.isValid(supplierId.trim())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid supplier ID.",
                });
            }
            matchQuery.supplier_id = new mongoose.Types.ObjectId(
                supplierId.trim(),
            );
        }

        if (itemIds && typeof itemIds === "string" && itemIds.trim() !== "") {
            const parsedIds = itemIds
                .split(",")
                .map((id) => id.trim())
                .filter((id) => mongoose.Types.ObjectId.isValid(id))
                .map((id) => new mongoose.Types.ObjectId(id));
            if (parsedIds.length > 0) {
                matchQuery["billRows.item_id"] = { $in: parsedIds };
            }
        }

        const fromDate = parseSriLankaDateBoundary(from, "start");
        const toDate = parseSriLankaDateBoundary(to, "end");

        if (fromDate || toDate) {
            matchQuery.createdAt = {};
            if (fromDate) matchQuery.createdAt.$gte = fromDate;
            if (toDate) matchQuery.createdAt.$lte = toDate;
        }

        const sortStage = getSortStage(sort);

        const pipeline = [
            { $match: matchQuery },
            {
                $addFields: {
                    total: {
                        $round: [
                            {
                                $reduce: {
                                    input: { $ifNull: ["$billRows", []] },
                                    initialValue: 0,
                                    in: {
                                        $add: [
                                            "$$value",
                                            {
                                                $multiply: [
                                                    {
                                                        $ifNull: [
                                                            "$$this.qty",
                                                            0,
                                                        ],
                                                    },
                                                    {
                                                        $ifNull: [
                                                            "$$this.billedUPrice",
                                                            0,
                                                        ],
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                },
                            },
                            2,
                        ],
                    },
                    supplierNameLower: {
                        $toLower: { $ifNull: ["$supplierName", ""] },
                    },
                    isPaid: false,
                    issuedAt: "$createdAt",
                },
            },
            { $sort: sortStage },
            { $project: { supplierNameLower: 0 } },
            { $skip: skip },
            { $limit: limit },
        ];

        const [bills, billsCount] = await Promise.all([
            CreditBill.aggregate(pipeline),
            CreditBill.countDocuments(matchQuery),
        ]);

        return res.status(200).json({
            success: true,
            message: "Credit purchases fetched successfully.",
            page,
            limit,
            count: billsCount,
            totalPages: Math.max(1, Math.ceil(billsCount / limit)),
            data: bills,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

// Shared credential & permission verification for settling single or multiple credit bills
async function verifySettleAuthorization(req) {
    const { authUsername, authPassword } = req.body || {};

    const callerCanSettle = await hasPermission(
        req.user?.role,
        "settleCreditPurchase",
    );

    if (callerCanSettle) {
        if (!authPassword) {
            return {
                errorStatus: 401,
                errorMessage:
                    "Please enter your password to confirm settling credit purchase(s).",
            };
        }

        const selfUser = await User.findById(req.user._id);
        if (
            !selfUser ||
            !(await selfUser.matchPassword(String(authPassword)))
        ) {
            return {
                errorStatus: 401,
                errorMessage: "Invalid password.",
            };
        }

        return { authorizingUser: selfUser };
    }

    if (!authUsername || !authPassword) {
        return {
            errorStatus: 401,
            errorMessage:
                "Authorized person username and password are required to settle credit purchase(s).",
        };
    }

    const authUser = await User.findOne({
        username: String(authUsername).trim().toLowerCase(),
    });

    if (!authUser || !(await authUser.matchPassword(String(authPassword)))) {
        return {
            errorStatus: 401,
            errorMessage: "Invalid username or password.",
        };
    }

    const authUserCanSettle = await hasPermission(
        authUser.role,
        "settleCreditPurchase",
    );
    if (!authUserCanSettle) {
        return {
            errorStatus: 403,
            errorMessage:
                "Access denied! Provided credentials do not have permission to settle credit purchases.",
        };
    }

    return { authorizingUser: authUser };
}

// SETTLE CREDIT PURCHASE (moves doc from creditbills -> bills with SAME _id & FRESH createdAt)
async function settleCreditBill(req, res) {
    try {
        const { id } = req.params;

        const authResult = await verifySettleAuthorization(req);
        if (authResult.errorStatus) {
            return res.status(authResult.errorStatus).json({
                success: false,
                message: authResult.errorMessage,
            });
        }
        const { authorizingUser } = authResult;

        const isObjectId = mongoose.Types.ObjectId.isValid(id);
        const query = isObjectId
            ? { $or: [{ _id: id }, { billId: id }] }
            : { billId: id };

        const creditBill = await CreditBill.findOne(query).lean();
        if (!creditBill) {
            return res.status(404).json({
                success: false,
                message: "Unpaid credit purchase not found or already paid.",
            });
        }

        const now = new Date();
        const settledPayload = {
            _id: creditBill._id,
            billId: creditBill.billId,
            supplier_id: creditBill.supplier_id,
            supplierName: creditBill.supplierName,
            billRows: creditBill.billRows,
            purchaseType: "Credit",
            issuedAt: creditBill.createdAt,
            settledBy: authorizingUser._id,
            settledByName: getUserDisplayName(authorizingUser),
            createdAt: now,
            updatedAt: now,
        };

        // Insert into `bills` with exact same _id and fresh createdAt (works without replica set)
        const billDoc = new Bill(settledPayload);
        await billDoc.validate();
        await Bill.collection.insertOne({
            ...settledPayload,
            __v: 0,
        });

        try {
            await CreditBill.deleteOne({ _id: creditBill._id });
        } catch (deleteErr) {
            // Rollback insert if deletion from creditbills fails
            await Bill.deleteOne({ _id: creditBill._id }).catch(() => {});
            throw deleteErr;
        }

        const total =
            Math.round(
                (creditBill.billRows || []).reduce(
                    (sum, row) =>
                        sum +
                        (Number(row.qty) || 0) *
                            (Number(row.billedUPrice) || 0),
                    0,
                ) * 100,
            ) / 100;

        let supplierContactNo = "";
        if (
            creditBill.supplier_id &&
            mongoose.Types.ObjectId.isValid(creditBill.supplier_id)
        ) {
            const supplier = await Supplier.findById(creditBill.supplier_id)
                .select("contactNo")
                .lean();
            if (supplier?.contactNo) {
                supplierContactNo = supplier.contactNo;
            }
        }

        return res.status(200).json({
            success: true,
            message: "Credit purchase marked as PAID and moved to Purchase History.",
            data: {
                ...settledPayload,
                total,
                supplierContactNo,
                isPaid: true,
            },
        });
    } catch (error) {
        console.error("settleCreditBill error:", error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
}

// SETTLE MULTIPLE CREDIT PURCHASES (moves selected docs from creditbills -> bills with SAME _ids & FRESH createdAt)
async function settleMultipleCreditBills(req, res) {
    try {
        const { billIds } = req.body || {};

        if (!Array.isArray(billIds) || billIds.length === 0) {
            return res.status(400).json({
                success: false,
                message:
                    "Please select at least one credit purchase to settle.",
            });
        }

        const uniqueIds = Array.from(
            new Set(
                billIds
                    .map((id) => String(id || "").trim())
                    .filter(Boolean),
            ),
        );

        if (uniqueIds.length === 0) {
            return res.status(400).json({
                success: false,
                message:
                    "Please select at least one valid credit purchase to settle.",
            });
        }

        const authResult = await verifySettleAuthorization(req);
        if (authResult.errorStatus) {
            return res.status(authResult.errorStatus).json({
                success: false,
                message: authResult.errorMessage,
            });
        }
        const { authorizingUser } = authResult;

        const objectIds = uniqueIds
            .filter((id) => mongoose.Types.ObjectId.isValid(id))
            .map((id) => new mongoose.Types.ObjectId(id));

        const orConditions = [{ billId: { $in: uniqueIds } }];
        if (objectIds.length > 0) {
            orConditions.unshift({ _id: { $in: objectIds } });
        }

        const creditBills = await CreditBill.find({
            $or: orConditions,
        }).lean();

        if (creditBills.length === 0) {
            return res.status(404).json({
                success: false,
                message:
                    "Selected credit purchase(s) were not found or have already been paid.",
            });
        }

        if (creditBills.length < uniqueIds.length) {
            return res.status(409).json({
                success: false,
                message:
                    "One or more selected credit purchases have already been settled. Please refresh the table and try again.",
            });
        }

        const now = new Date();
        const settledByName = getUserDisplayName(authorizingUser);
        const docsToInsert = [];
        const billTotalsById = new Map();
        let totalSettledAmount = 0;

        for (const cb of creditBills) {
            const billTotal =
                Math.round(
                    (cb.billRows || []).reduce(
                        (sum, row) =>
                            sum +
                            (Number(row.qty) || 0) *
                                (Number(row.billedUPrice) || 0),
                        0,
                    ) * 100,
                ) / 100;
            billTotalsById.set(String(cb._id), billTotal);
            totalSettledAmount += billTotal;

            const settledPayload = {
                _id: cb._id,
                billId: cb.billId,
                supplier_id: cb.supplier_id,
                supplierName: cb.supplierName,
                billRows: cb.billRows,
                purchaseType: "Credit",
                issuedAt: cb.createdAt,
                settledBy: authorizingUser._id,
                settledByName,
                createdAt: now,
                updatedAt: now,
            };

            const billDoc = new Bill(settledPayload);
            await billDoc.validate();
            docsToInsert.push({
                ...settledPayload,
                __v: 0,
            });
        }

        totalSettledAmount = Math.round(totalSettledAmount * 100) / 100;
        const settledObjectIds = creditBills.map((cb) => cb._id);

        await Bill.collection.insertMany(docsToInsert, { ordered: true });

        try {
            await CreditBill.deleteMany({ _id: { $in: settledObjectIds } });
        } catch (deleteErr) {
            await Bill.deleteMany({ _id: { $in: settledObjectIds } }).catch(
                () => {},
            );
            throw deleteErr;
        }

        const supplierIds = Array.from(
            new Set(
                creditBills
                    .map((cb) => String(cb.supplier_id || ""))
                    .filter((sid) => mongoose.Types.ObjectId.isValid(sid)),
            ),
        );
        const supplierDocs =
            supplierIds.length > 0
                ? await Supplier.find({ _id: { $in: supplierIds } })
                      .select("contactNo")
                      .lean()
                : [];
        const contactBySupplierId = new Map(
            supplierDocs.map((s) => [String(s._id), s.contactNo || ""]),
        );

        const settledBills = docsToInsert.map(({ __v, ...doc }) => ({
            ...doc,
            total: billTotalsById.get(String(doc._id)) ?? 0,
            supplierContactNo:
                contactBySupplierId.get(String(doc.supplier_id || "")) || "",
            isPaid: true,
        }));

        return res.status(200).json({
            success: true,
            message: `${creditBills.length} credit ${creditBills.length === 1 ? "purchase" : "purchases"} settled successfully.`,
            data: {
                settledCount: creditBills.length,
                totalSettledAmount,
                settledBillIds: creditBills.map((cb) => cb.billId),
                settledBills,
            },
        });
    } catch (error) {
        console.error("settleMultipleCreditBills error:", error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    createCreditBill,
    readMultipleCreditBillsPaginated,
    settleCreditBill,
    settleMultipleCreditBills,
};
