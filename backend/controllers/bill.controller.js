const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Bill = require("../models/bill.model");
const CreditBill = require("../models/creditBill.model");
const Supplier = require("../models/supplier.model");
const Item = require("../models/item.model");
const User = require("../models/user.model");
const { hasPermission } = require("../services/permissionService");
const {
    RUBBER_LATEX_KEY,
    computeRubberLatexMetrics,
    floor2,
    round2,
} = require("../constants/parametricItems");

/**
 * Parses a YYYY-MM-DD date string into a UTC Date corresponding to the start or end
 * of that calendar day in Sri Lanka time (Asia/Colombo, UTC+05:30).
 *
 * @param {string} dateStr
 * @param {"start" | "end"} boundary
 * @returns {Date | null}
 */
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

/**
 * Builds the MongoDB sort object for the requested sort key.
 *
 * @param {string | undefined} sortKey
 * @returns {Record<string, 1 | -1>}
 */
function getBillSortStage(sortKey) {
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

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */

//CREATE
async function createSingleBill(req, res) {
    try {
        const { billRows } = req.body;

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

        const itemIds = billRows
            .map((r) => r.item_id)
            .filter((id) => mongoose.Types.ObjectId.isValid(id));

        const itemsInDb = await Item.find({ _id: { $in: itemIds } })
            .select(
                "name type parametricKey parametricConfig minUnitPrice maxUnitPrice",
            )
            .lean();
        const itemMap = new Map(
            itemsInDb.map((item) => [String(item._id), item]),
        );

        const processedRows = [];

        for (const row of billRows) {
            const dbItem = itemMap.get(String(row.item_id));
            const price = round2(row.billedUPrice);

            if (dbItem) {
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
            }

            if (
                dbItem?.type === "Parametric" &&
                dbItem?.parametricKey === RUBBER_LATEX_KEY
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
                    itemName: row.itemName || dbItem?.name || "",
                    itemType: "Flat-Rate",
                    qty: flooredQty,
                    billedUPrice: price,
                });
            }
        }

        const [existingPaid, existingCredit] = await Promise.all([
            Bill.findOne({ billId: req.body.billId }).select("_id").lean(),
            CreditBill.findOne({ billId: req.body.billId }).select("_id").lean(),
        ]);
        if (existingPaid || existingCredit) {
            return res.status(409).json({
                success: false,
                message: `Invoice ID "${req.body.billId}" already exists.`,
            });
        }

        const newBill = await Bill.create({
            billId: req.body.billId,
            supplier_id: req.body.supplier_id,
            supplierName: req.body.supplierName,
            billRows: processedRows,
            purchaseType: "Cash",
            issuedAt: null,
        });

        return res.status(201).json({
            success: true,
            meessage: "Invoice created successfully.",
            message: "Invoice created successfully.",
            data: newBill,
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

//READ
async function readMultipleBillsPaginated(req, res) {
    try {
        const limit = Math.max(1, parseInt(req.query.limit, 10) || 25);
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const skip = (page - 1) * limit;

        const { supplierId, from, to, sort } = req.query;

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

        const fromDate = parseSriLankaDateBoundary(from, "start");
        const toDate = parseSriLankaDateBoundary(to, "end");

        if (fromDate || toDate) {
            matchQuery.createdAt = {};
            if (fromDate) {
                matchQuery.createdAt.$gte = fromDate;
            }
            if (toDate) {
                matchQuery.createdAt.$lte = toDate;
            }
        }

        const sortStage = getBillSortStage(sort);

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
                },
            },
            { $sort: sortStage },
            { $project: { supplierNameLower: 0 } },
            { $skip: skip },
            { $limit: limit },
        ];

        const [bills, billsCount] = await Promise.all([
            Bill.aggregate(pipeline),
            Bill.countDocuments(matchQuery),
        ]);

        res.status(200).json({
            success: true,
            message: "Invoices fetched successfully.",
            page,
            limit,
            count: billsCount,
            totalPages: Math.max(1, Math.ceil(billsCount / limit)),
            data: bills,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function readSingleBillById(req, res) {
    try {
        const { id } = req.params;
        const isObjectId = mongoose.Types.ObjectId.isValid(id);

        const query = isObjectId
            ? { $or: [{ _id: id }, { billId: id }] }
            : { billId: id };

        let doc = await Bill.findOne(query).lean();
        let isPaid = true;

        if (!doc) {
            doc = await CreditBill.findOne(query).lean();
            if (!doc) {
                return res
                    .status(404)
                    .json({ success: false, message: "Invoice not found." });
            }
            isPaid = false;
        }

        // Dynamic access control depending on paid vs unpaid credit bill
        const hasDirectHistory = await hasPermission(
            req.user?.role,
            "viewPurchaseHistoryDirect",
        );
        const canUseAuthView = await hasPermission(
            req.user?.role,
            "useAuthorizedPurchaseHistory",
        );

        let hasValidOwnerToken = false;
        const viewToken = req.headers["x-owner-auth-token"];
        if (viewToken) {
            try {
                const decoded = jwt.verify(
                    String(viewToken),
                    process.env.JWT_SECRET,
                );
                hasValidOwnerToken =
                    decoded.purpose === "purchase_history_view" &&
                    String(decoded.authorizedForId) === String(req.user?._id);
            } catch {
                hasValidOwnerToken = false;
            }
        }

        if (isPaid) {
            if (!hasDirectHistory && !(canUseAuthView && hasValidOwnerToken)) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! Owner authorization is required to view this paid invoice.",
                });
            }
        } else {
            const canViewCredit = await hasPermission(
                req.user?.role,
                "viewCreditPurchases",
            );
            if (!canViewCredit && !hasDirectHistory && !hasValidOwnerToken) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Access denied! You do not have permission to view credit purchases.",
                });
            }
        }

        const total =
            Math.round(
                (doc.billRows || []).reduce(
                    (sum, row) =>
                        sum +
                        (Number(row.qty) || 0) *
                            (Number(row.billedUPrice) || 0),
                    0,
                ) * 100,
            ) / 100;

        let supplierContactNo = "";
        if (
            doc.supplier_id &&
            mongoose.Types.ObjectId.isValid(doc.supplier_id)
        ) {
            const supplier = await Supplier.findById(doc.supplier_id)
                .select("contactNo")
                .lean();
            if (supplier && supplier.contactNo) {
                supplierContactNo = supplier.contactNo;
            }
        }

        const purchaseType = isPaid ? doc.purchaseType || "Cash" : "Credit";
        const issuedAt = isPaid
            ? doc.issuedAt || doc.createdAt
            : doc.createdAt;

        res.status(200).json({
            success: true,
            message: "Invoice fetched succesfully.",
            data: {
                ...doc,
                total,
                supplierContactNo,
                purchaseType,
                issuedAt,
                isPaid,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

// AUTHORIZE PURCHASE HISTORY VIEW (Owner credentials -> 30-min scoped token)
async function authorizePurchaseHistoryView(req, res) {
    try {
        const { authUsername, authPassword } = req.body || {};

        if (!authUsername || !authPassword) {
            return res.status(400).json({
                success: false,
                message: "Owner username and password are required.",
            });
        }

        const ownerUser = await User.findOne({
            username: String(authUsername).trim().toLowerCase(),
        });

        if (
            !ownerUser ||
            !(await ownerUser.matchPassword(String(authPassword)))
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid Owner username or password.",
            });
        }

        if (ownerUser.role !== "Owner") {
            return res.status(403).json({
                success: false,
                message:
                    "Access denied! Only an Owner can authorize viewing Purchase History.",
            });
        }

        const authorizedByName =
            `${ownerUser.firstName || ""} ${ownerUser.lastName || ""}`.trim() ||
            ownerUser.username;

        const expiresInSeconds = 30 * 60;
        const expiresAt = new Date(
            Date.now() + expiresInSeconds * 1000,
        ).toISOString();

        const viewAuthToken = jwt.sign(
            {
                purpose: "purchase_history_view",
                authorizedById: ownerUser._id,
                authorizedByName,
                authorizedForId: req.user._id,
            },
            process.env.JWT_SECRET,
            { expiresIn: expiresInSeconds },
        );

        return res.status(200).json({
            success: true,
            message: "Owner authorization granted.",
            data: {
                viewAuthToken,
                authorizedByName,
                expiresAt,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

module.exports = {
    createSingleBill,
    readMultipleBillsPaginated,
    readSingleBillById,
    authorizePurchaseHistoryView,
};
