const mongoose = require("mongoose");
const Bill = require("../models/bill.model");
const CreditBill = require("../models/creditBill.model");
const Item = require("../models/item.model");

function parseSriLankaBoundary(dateStr, boundary) {
    if (!dateStr || typeof dateStr !== "string") return null;
    const trimmed = dateStr.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
    const suffix =
        boundary === "start" ? "T00:00:00.000+05:30" : "T23:59:59.999+05:30";
    const d = new Date(`${trimmed}${suffix}`);
    return isNaN(d.getTime()) ? null : d;
}

function round2(n) {
    const val = Number(n) || 0;
    return Math.round((val + Number.EPSILON) * 100) / 100;
}

function calcPercentChange(current, previous) {
    const curr = Number(current) || 0;
    const prev = Number(previous) || 0;
    if (prev === 0) {
        return curr > 0 ? 100 : 0;
    }
    return round2(((curr - prev) / prev) * 100);
}

function enumerateDays(fromStr, toStr) {
    const [fy, fm, fd] = fromStr.split("-").map(Number);
    const [ty, tm, td] = toStr.split("-").map(Number);
    const cur = new Date(Date.UTC(fy, fm - 1, fd));
    const end = new Date(Date.UTC(ty, tm - 1, td));
    const days = [];
    while (cur <= end && days.length <= 40) {
        const y = cur.getUTCFullYear();
        const m = String(cur.getUTCMonth() + 1).padStart(2, "0");
        const d = String(cur.getUTCDate()).padStart(2, "0");
        days.push(`${y}-${m}-${d}`);
        cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return days;
}

function formatDayBucketLabel(isoDay) {
    const months = [
        "JAN",
        "FEB",
        "MAR",
        "APR",
        "MAY",
        "JUN",
        "JUL",
        "AUG",
        "SEP",
        "OCT",
        "NOV",
        "DEC",
    ];
    const parts = isoDay.split("-");
    if (parts.length !== 3) return isoDay;
    const mIdx = Number(parts[1]) - 1;
    return `${parts[2]} ${months[mIdx] || parts[1]}`;
}

function formatMonthBucketLabel(isoMonth) {
    const months = [
        "JAN",
        "FEB",
        "MAR",
        "APR",
        "MAY",
        "JUN",
        "JUL",
        "AUG",
        "SEP",
        "OCT",
        "NOV",
        "DEC",
    ];
    const parts = isoMonth.split("-");
    if (parts.length !== 2) return isoMonth;
    const mIdx = Number(parts[1]) - 1;
    return `${months[mIdx] || parts[1]} ${parts[0].slice(-2)}`;
}

async function aggregateKpis(matchQuery, Model = Bill) {
    const [res] = await Model.aggregate([
        { $match: matchQuery },
        {
            $addFields: {
                billTotal: {
                    $reduce: {
                        input: { $ifNull: ["$billRows", []] },
                        initialValue: 0,
                        in: {
                            $add: [
                                "$$value",
                                {
                                    $multiply: [
                                        { $ifNull: ["$$this.qty", 0] },
                                        { $ifNull: ["$$this.billedUPrice", 0] },
                                    ],
                                },
                            ],
                        },
                    },
                },
                billQty: {
                    $reduce: {
                        input: { $ifNull: ["$billRows", []] },
                        initialValue: 0,
                        in: {
                            $add: ["$$value", { $ifNull: ["$$this.qty", 0] }],
                        },
                    },
                },
            },
        },
        {
            $group: {
                _id: null,
                totalSpend: { $sum: "$billTotal" },
                totalBills: { $sum: 1 },
                totalQuantity: { $sum: "$billQty" },
                supplierSet: { $addToSet: "$supplier_id" },
            },
        },
        {
            $project: {
                _id: 0,
                totalSpend: { $round: ["$totalSpend", 2] },
                totalBills: 1,
                totalQuantity: { $round: ["$totalQuantity", 2] },
                activeSuppliers: { $size: "$supplierSet" },
            },
        },
    ]);

    const totalSpend = res?.totalSpend || 0;
    const totalBills = res?.totalBills || 0;
    const totalQuantity = res?.totalQuantity || 0;
    const activeSuppliers = res?.activeSuppliers || 0;
    const averageOrderValue =
        totalBills > 0 ? round2(totalSpend / totalBills) : 0;

    return {
        totalSpend: round2(totalSpend),
        totalBills,
        averageOrderValue,
        activeSuppliers,
        totalQuantity: round2(totalQuantity),
    };
}

// GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD&supplierId=...
async function getProcurementReportSummary(req, res) {
    try {
        const { from, to, supplierId } = req.query;

        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const defaultToStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const thirtyAgo = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
        const defaultFromStr = `${thirtyAgo.getFullYear()}-${pad(thirtyAgo.getMonth() + 1)}-${pad(thirtyAgo.getDate())}`;

        const fromStr =
            typeof from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(from.trim())
                ? from.trim()
                : defaultFromStr;
        const toStr =
            typeof to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(to.trim())
                ? to.trim()
                : defaultToStr;

        const fromDate = parseSriLankaBoundary(fromStr, "start");
        const toDate = parseSriLankaBoundary(toStr, "end");

        if (!fromDate || !toDate || fromDate > toDate) {
            return res.status(400).json({
                success: false,
                message: "Invalid date range provided for report.",
            });
        }

        const baseFilter = {};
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
            baseFilter.supplier_id = new mongoose.Types.ObjectId(
                supplierId.trim(),
            );
        }

        const currentMatch = {
            ...baseFilter,
            createdAt: { $gte: fromDate, $lte: toDate },
        };

        const durationMs = toDate.getTime() - fromDate.getTime() + 1;
        const prevToDate = new Date(fromDate.getTime() - 1);
        const prevFromDate = new Date(fromDate.getTime() - durationMs);

        const prevMatch = {
            ...baseFilter,
            createdAt: { $gte: prevFromDate, $lte: prevToDate },
        };

        const spanDays = Math.max(
            1,
            Math.round(durationMs / (24 * 60 * 60 * 1000)),
        );
        const granularity =
            spanDays <= 35 ? "day" : spanDays <= 120 ? "week" : "month";
        const dateFormat =
            granularity === "day"
                ? "%Y-%m-%d"
                : granularity === "week"
                  ? "%G-W%V"
                  : "%Y-%m";

        const [
            currentKpis,
            previousKpis,
            creditSettledCurrent,
            creditSettledPrev,
            unpaidCreditAgg,
            rawTrend,
            rawItemStats,
            rawSupplierStats,
            allItemsCatalog,
        ] = await Promise.all([
            aggregateKpis(currentMatch),
            aggregateKpis(prevMatch),
            aggregateKpis({ ...currentMatch, purchaseType: "Credit" }),
            aggregateKpis({ ...prevMatch, purchaseType: "Credit" }),
            aggregateKpis(baseFilter, CreditBill),
            // 1. Spend trend over time
            Bill.aggregate([
                { $match: currentMatch },
                {
                    $addFields: {
                        billTotal: {
                            $reduce: {
                                input: { $ifNull: ["$billRows", []] },
                                initialValue: 0,
                                in: {
                                    $add: [
                                        "$$value",
                                        {
                                            $multiply: [
                                                { $ifNull: ["$$this.qty", 0] },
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
                        bucket: {
                            $dateToString: {
                                format: dateFormat,
                                date: "$createdAt",
                                timezone: "Asia/Colombo",
                            },
                        },
                    },
                },
                {
                    $group: {
                        _id: "$bucket",
                        totalSpend: { $sum: "$billTotal" },
                        billCount: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
            // 2. Per-item spend, quantity & price variance
            Bill.aggregate([
                { $match: currentMatch },
                { $sort: { createdAt: 1, _id: 1 } },
                { $unwind: "$billRows" },
                {
                    $group: {
                        _id: "$billRows.item_id",
                        itemName: { $last: "$billRows.itemName" },
                        totalSpend: {
                            $sum: {
                                $multiply: [
                                    { $ifNull: ["$billRows.qty", 0] },
                                    { $ifNull: ["$billRows.billedUPrice", 0] },
                                ],
                            },
                        },
                        totalQty: { $sum: { $ifNull: ["$billRows.qty", 0] } },
                        occurrences: { $sum: 1 },
                        minBilledPrice: { $min: "$billRows.billedUPrice" },
                        maxBilledPrice: { $max: "$billRows.billedUPrice" },
                        avgBilledPrice: { $avg: "$billRows.billedUPrice" },
                        earliestPrice: { $first: "$billRows.billedUPrice" },
                        latestPrice: { $last: "$billRows.billedUPrice" },
                    },
                },
            ]),
            // 3. Top Suppliers by Spend
            Bill.aggregate([
                { $match: currentMatch },
                {
                    $addFields: {
                        billTotal: {
                            $reduce: {
                                input: { $ifNull: ["$billRows", []] },
                                initialValue: 0,
                                in: {
                                    $add: [
                                        "$$value",
                                        {
                                            $multiply: [
                                                { $ifNull: ["$$this.qty", 0] },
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
                    },
                },
                {
                    $group: {
                        _id: "$supplier_id",
                        supplierName: { $last: "$supplierName" },
                        totalSpend: { $sum: "$billTotal" },
                        billCount: { $sum: 1 },
                    },
                },
                { $sort: { totalSpend: -1 } },
            ]),
            // 4. Current item catalog for default unitPrice comparison
            Item.find()
                .select("name unitPrice minUnitPrice maxUnitPrice")
                .lean(),
        ]);

        // Build continuous spendTrend
        let spendTrend = [];
        if (granularity === "day") {
            const trendMap = new Map(rawTrend.map((t) => [t._id, t]));
            const allDays = enumerateDays(fromStr, toStr);
            spendTrend = allDays.map((day) => {
                const entry = trendMap.get(day);
                return {
                    bucket: day,
                    label: formatDayBucketLabel(day),
                    totalSpend: round2(entry?.totalSpend || 0),
                    billCount: entry?.billCount || 0,
                };
            });
        } else {
            spendTrend = rawTrend.map((entry) => ({
                bucket: entry._id,
                label:
                    granularity === "month"
                        ? formatMonthBucketLabel(entry._id)
                        : entry._id,
                totalSpend: round2(entry.totalSpend || 0),
                billCount: entry.billCount || 0,
            }));
        }

        const totalPeriodSpend = currentKpis.totalSpend;
        const catalogMap = new Map(
            allItemsCatalog.map((it) => [String(it._id), it]),
        );

        const enrichedItems = rawItemStats.map((it) => {
            const catalogItem = catalogMap.get(String(it._id));
            const totalSpend = round2(it.totalSpend);
            const totalQty = round2(it.totalQty);
            const minP = round2(it.minBilledPrice);
            const maxP = round2(it.maxBilledPrice);
            const avgP = round2(it.avgBilledPrice);
            const earliestP = round2(it.earliestPrice);
            const latestP = round2(it.latestPrice);
            const defaultP = catalogItem ? round2(catalogItem.unitPrice) : null;

            const priceChangePct =
                earliestP > 0
                    ? round2(((latestP - earliestP) / earliestP) * 100)
                    : 0;
            const spreadPct =
                minP > 0 ? round2(((maxP - minP) / minP) * 100) : 0;
            const vsDefaultPct =
                defaultP && defaultP > 0
                    ? round2(((avgP - defaultP) / defaultP) * 100)
                    : 0;

            return {
                itemId: String(it._id),
                itemName: catalogItem?.name || it.itemName || "Unknown Item",
                totalSpend,
                totalQty,
                occurrences: it.occurrences || 0,
                spendSharePct:
                    totalPeriodSpend > 0
                        ? round2((totalSpend / totalPeriodSpend) * 100)
                        : 0,
                minBilledPrice: minP,
                maxBilledPrice: maxP,
                avgBilledPrice: avgP,
                earliestPrice: earliestP,
                latestPrice: latestP,
                currentDefaultPrice: defaultP,
                priceChangePct,
                spreadPct,
                vsDefaultPct,
            };
        });

        const topItemsBySpend = [...enrichedItems]
            .sort((a, b) => b.totalSpend - a.totalSpend)
            .slice(0, 10);

        const topItemsByQty = [...enrichedItems]
            .sort((a, b) => b.totalQty - a.totalQty)
            .slice(0, 10);

        const priceVariance = [...enrichedItems]
            .sort(
                (a, b) =>
                    Math.abs(b.priceChangePct) - Math.abs(a.priceChangePct) ||
                    b.spreadPct - a.spreadPct ||
                    b.totalSpend - a.totalSpend,
            )
            .slice(0, 12);

        const topSuppliers = rawSupplierStats.map((s) => {
            const totalSpend = round2(s.totalSpend);
            const billCount = s.billCount || 0;
            return {
                supplierId: String(s._id),
                supplierName: s.supplierName || "Unknown",
                totalSpend,
                billCount,
                avgBillValue: billCount > 0 ? round2(totalSpend / billCount) : 0,
                spendSharePct:
                    totalPeriodSpend > 0
                        ? round2((totalSpend / totalPeriodSpend) * 100)
                        : 0,
            };
        });

        return res.status(200).json({
            success: true,
            data: {
                range: {
                    from: fromStr,
                    to: toStr,
                    granularity,
                    spanDays,
                },
                kpis: {
                    ...currentKpis,
                    previous: previousKpis,
                    spendChangePct: calcPercentChange(
                        currentKpis.totalSpend,
                        previousKpis.totalSpend,
                    ),
                    billsChangePct: calcPercentChange(
                        currentKpis.totalBills,
                        previousKpis.totalBills,
                    ),
                    aovChangePct: calcPercentChange(
                        currentKpis.averageOrderValue,
                        previousKpis.averageOrderValue,
                    ),
                    suppliersChangePct: calcPercentChange(
                        currentKpis.activeSuppliers,
                        previousKpis.activeSuppliers,
                    ),
                    qtyChangePct: calcPercentChange(
                        currentKpis.totalQuantity,
                        previousKpis.totalQuantity,
                    ),
                    creditBillsSettledCount: creditSettledCurrent.totalBills,
                    creditBillsSettledSpend: creditSettledCurrent.totalSpend,
                    creditSettledCountChangePct: calcPercentChange(
                        creditSettledCurrent.totalBills,
                        creditSettledPrev.totalBills,
                    ),
                    creditSettledSpendChangePct: calcPercentChange(
                        creditSettledCurrent.totalSpend,
                        creditSettledPrev.totalSpend,
                    ),
                    unpaidCreditCount: unpaidCreditAgg.totalBills,
                    unpaidCreditTotal: unpaidCreditAgg.totalSpend,
                    previousCreditSettledCount: creditSettledPrev.totalBills,
                    previousCreditSettledSpend: creditSettledPrev.totalSpend,
                },
                spendTrend,
                topItemsBySpend,
                topItemsByQty,
                topSuppliers,
                priceVariance,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    getProcurementReportSummary,
};
