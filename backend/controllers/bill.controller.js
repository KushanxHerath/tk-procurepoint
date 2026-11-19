const mongoose = require("mongoose");
const Bill = require("../models/bill.model");
const Supplier = require("../models/supplier.model");
const Item = require("../models/item.model");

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

        if (billRows.some((r) => !(Number(r.qty) > 0))) {
            return res.status(400).json({
                success: false,
                message: "Quantity can not be 0.00.",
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
            .select("name minUnitPrice maxUnitPrice")
            .lean();
        const itemMap = new Map(
            itemsInDb.map((item) => [String(item._id), item]),
        );

        for (const row of billRows) {
            const dbItem = itemMap.get(String(row.item_id));
            if (!dbItem) continue;

            const price = Number(row.billedUPrice);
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

        const newBill = await Bill.create({ ...req.body });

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

        const bill = await Bill.findOne(query).lean();

        if (!bill) {
            return res
                .status(404)
                .json({ success: false, message: "Invoice not found." });
        }

        const total =
            Math.round(
                (bill.billRows || []).reduce(
                    (sum, row) =>
                        sum + (Number(row.qty) || 0) * (Number(row.billedUPrice) || 0),
                    0,
                ) * 100,
            ) / 100;

        let supplierContactNo = "";
        if (bill.supplier_id && mongoose.Types.ObjectId.isValid(bill.supplier_id)) {
            const supplier = await Supplier.findById(bill.supplier_id)
                .select("contactNo")
                .lean();
            if (supplier && supplier.contactNo) {
                supplierContactNo = supplier.contactNo;
            }
        }

        res.status(200).json({
            success: true,
            message: "Invoice fetched succesfully.",
            data: {
                ...bill,
                total,
                supplierContactNo,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    createSingleBill,
    readMultipleBillsPaginated,
    readSingleBillById,
};
