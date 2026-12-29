import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Select from "react-select";
import {
    Activity,
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    CheckCircle2,
    Clock,
    Download,
    ExternalLink,
    FileText,
    Minus,
    Package,
    PieChart,
    Receipt,
    Scale,
    TrendingUp,
    Users,
    Wallet,
} from "lucide-react";
import DateRangePicker, {
    formatISODate,
    type DateRangeValue,
} from "../../Components/DateRangePicker/DateRangePicker";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import { usePermissionStore } from "../../stores/permissionStore";
import { useSupplierStore } from "../../stores/supplierStore";
import { usePurchaseHistoryStore } from "../../stores/purchaseHistoryStore";
import {
    getProcurementReportSummary,
    type ReportSummaryData,
    type SpendTrendPoint,
} from "../../services/reportService";
import {
    formatPhoneNumber,
    formatPrice,
} from "../../utility/formatting";
import { createUnifiedSelectStyles } from "../../utility/selectStyles";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";
import { exportReportCsv, exportReportPdfSummary } from "./reportExport";
import "./Reports.css";

type PresetKey = "today" | "week" | "month" | "last30" | "ytd" | "custom";

interface SupplierOption {
    value: string;
    label: string;
    name: string;
    rawPhone: string;
    formattedPhone: string;
}

const UNKNOWN_SUPPLIER_ID = "6aed834a6ab8f052b5c65112";

const DONUT_COLORS = [
    "#fd6100",
    "#2563eb",
    "#16a34a",
    "#f59e0b",
    "#8b5cf6",
    "#ec4899",
    "#0891b2",
    "#8b7d75",
];

const supplierSelectStyles = createUnifiedSelectStyles<SupplierOption>({
    width: "240px",
    menuWidth: "280px",
    height: "36px",
    minHeight: "36px",
});

function getPresetRange(preset: Exclude<PresetKey, "custom">): {
    start: Date;
    end: Date;
} {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (preset) {
        case "today":
            return { start: today, end: today };
        case "week": {
            const dayOfWeek = (today.getDay() + 6) % 7; // Monday = 0
            const monday = new Date(today);
            monday.setDate(today.getDate() - dayOfWeek);
            return { start: monday, end: today };
        }
        case "month": {
            const firstOfMonth = new Date(
                today.getFullYear(),
                today.getMonth(),
                1,
            );
            return { start: firstOfMonth, end: today };
        }
        case "last30": {
            const start = new Date(today);
            start.setDate(today.getDate() - 29);
            return { start, end: today };
        }
        case "ytd": {
            const jan1 = new Date(today.getFullYear(), 0, 1);
            return { start: jan1, end: today };
        }
    }
}

function formatCompactMoney(val: number): string {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
    return val.toFixed(0);
}

function DeltaBadge({ pct }: { pct: number }) {
    if (pct > 0) {
        return (
            <span className="reports-kpi-delta reports-kpi-delta--up">
                <ArrowUpRight size={13} />
                <span>+{pct.toFixed(1)}% vs prev</span>
            </span>
        );
    }
    if (pct < 0) {
        return (
            <span className="reports-kpi-delta reports-kpi-delta--down">
                <ArrowDownRight size={13} />
                <span>{pct.toFixed(1)}% vs prev</span>
            </span>
        );
    }
    return (
        <span className="reports-kpi-delta reports-kpi-delta--flat">
            <Minus size={13} />
            <span>0.0% vs prev</span>
        </span>
    );
}

function SpendTrendChart({ data }: { data: SpendTrendPoint[] }) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    if (data.length === 0 || data.every((d) => d.totalSpend === 0)) {
        return (
            <div className="reports-empty">
                No spend recorded during the selected date range.
            </div>
        );
    }

    const width = 560;
    const height = 220;
    const padLeft = 52;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxSpend = Math.max(...data.map((d) => d.totalSpend), 1);
    const niceMax = Math.ceil((maxSpend * 1.12) / 100) * 100;

    const barGap = Math.max(2, Math.min(8, plotW / data.length / 4));
    const barW = Math.max(
        4,
        Math.min(34, (plotW - barGap * (data.length - 1)) / data.length),
    );
    const totalBarsWidth =
        barW * data.length + barGap * Math.max(0, data.length - 1);
    const startX = padLeft + Math.max(0, (plotW - totalBarsWidth) / 2);

    const gridTicks = [0, 0.25, 0.5, 0.75, 1];
    const labelStep = Math.max(1, Math.ceil(data.length / 7));

    const hoveredPoint =
        hoveredIdx !== null ? data[hoveredIdx] ?? null : null;

    return (
        <div className="trend-chart-wrap">
            {hoveredPoint && (
                <div className="trend-tooltip">
                    <div style={{ fontWeight: 600 }}>{hoveredPoint.label}</div>
                    <div className="mono">
                        LKR {formatPrice(hoveredPoint.totalSpend)}
                    </div>
                    <div style={{ fontSize: "11px", color: "#fed7aa" }}>
                        {hoveredPoint.billCount}{" "}
                        {hoveredPoint.billCount === 1 ? "bill" : "bills"}
                    </div>
                </div>
            )}

            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="trend-svg"
                preserveAspectRatio="none"
            >
                {gridTicks.map((t, i) => {
                    const y = padTop + plotH * (1 - t);
                    const val = niceMax * t;
                    return (
                        <g key={i}>
                            <line
                                x1={padLeft}
                                y1={y}
                                x2={width - padRight}
                                y2={y}
                                stroke="#ede4da"
                                strokeDasharray={t === 0 ? undefined : "3 3"}
                            />
                            <text
                                x={padLeft - 8}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="#8b7d75"
                                fontFamily="Fira Code, monospace"
                            >
                                {formatCompactMoney(val)}
                            </text>
                        </g>
                    );
                })}

                {data.map((pt, idx) => {
                    const h = (pt.totalSpend / niceMax) * plotH;
                    const x = startX + idx * (barW + barGap);
                    const y = padTop + plotH - h;
                    const showLabel =
                        idx === 0 ||
                        idx === data.length - 1 ||
                        idx % labelStep === 0;

                    return (
                        <g
                            key={pt.bucket}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                        >
                            <rect
                                x={x}
                                y={Math.max(padTop, y)}
                                width={barW}
                                height={Math.max(pt.totalSpend > 0 ? 2 : 0, h)}
                                rx={3}
                                className="trend-bar"
                                opacity={
                                    hoveredIdx === null || hoveredIdx === idx
                                        ? 1
                                        : 0.45
                                }
                            />
                            {showLabel && (
                                <text
                                    x={x + barW / 2}
                                    y={height - 10}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fill="#786b62"
                                >
                                    {pt.label}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

function SupplierDonutChart({
    slices,
    totalSpend,
}: {
    slices: { label: string; value: number; pct: number; color: string }[];
    totalSpend: number;
}) {
    const radius = 64;
    const strokeWidth = 24;
    const circumference = 2 * Math.PI * radius;

    let cumulativePct = 0;

    return (
        <div className="donut-wrap">
            <svg width="175" height="175" viewBox="0 0 175 175">
                <circle
                    cx="87.5"
                    cy="87.5"
                    r={radius}
                    fill="none"
                    stroke="#f3ece4"
                    strokeWidth={strokeWidth}
                />
                {slices.map((s, idx) => {
                    const dash = (s.pct / 100) * circumference;
                    const offset = -((cumulativePct / 100) * circumference);
                    cumulativePct += s.pct;
                    return (
                        <circle
                            key={idx}
                            cx="87.5"
                            cy="87.5"
                            r={radius}
                            fill="none"
                            stroke={s.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={`${dash} ${circumference - dash}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 87.5 87.5)"
                        >
                            <title>
                                {s.label}: LKR {formatPrice(s.value)} (
                                {s.pct.toFixed(1)}%)
                            </title>
                        </circle>
                    );
                })}
            </svg>

            <div className="donut-center">
                <span className="donut-center-label">Total Spend</span>
                <span className="donut-center-val mono">
                    {formatCompactMoney(totalSpend)}
                </span>
            </div>
        </div>
    );
}

function Reports() {
    const navigate = useNavigate();
    const isOwner = usePermissionStore((state) => state.can("viewReports"));
    const suppliers = useSupplierStore((state) => state.suppliers);

    const [preset, setPreset] = useState<PresetKey>("last30");
    const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
        const { start, end } = getPresetRange("last30");
        return { type: "range", start, end };
    });
    const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
    const [topItemMode, setTopItemMode] = useState<"spend" | "qty">("spend");

    const [report, setReport] = useState<ReportSummaryData | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const supplierOptions = useMemo<SupplierOption[]>(() => {
        const list = [...suppliers];
        if (!list.some((s) => s._id === UNKNOWN_SUPPLIER_ID)) {
            list.unshift({
                _id: UNKNOWN_SUPPLIER_ID,
                name: "Unknown",
                contactNo: "",
            });
        }
        return list
            .filter((s) => Boolean(s._id))
            .map((s) => {
                const rawPhone = (s.contactNo || "").replace(/\s+/g, "");
                const formattedPhone = s.contactNo
                    ? formatPhoneNumber(s.contactNo)
                    : "";
                return {
                    value: s._id!,
                    label: `${s.name} ${formattedPhone}`.trim(),
                    name: s.name,
                    rawPhone,
                    formattedPhone,
                };
            });
    }, [suppliers]);

    const selectedSupplierOption = useMemo<SupplierOption | null>(() => {
        if (!selectedSupplierId) return null;
        return (
            supplierOptions.find((o) => o.value === selectedSupplierId) ?? null
        );
    }, [selectedSupplierId, supplierOptions]);

    const effectiveRange = useMemo(() => {
        if (dateRange.type !== "all" && dateRange.start && dateRange.end) {
            return {
                from: formatISODate(dateRange.start),
                to: formatISODate(dateRange.end),
            };
        }
        const { start, end } = getPresetRange("last30");
        return { from: formatISODate(start), to: formatISODate(end) };
    }, [dateRange]);

    const fetchReport = useCallback(async () => {
        if (!isOwner) return;
        setLoading(true);
        setError(null);
        try {
            const res = await getProcurementReportSummary({
                from: effectiveRange.from,
                to: effectiveRange.to,
                supplierId: selectedSupplierId || undefined,
            });
            setReport(res.data);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to load procurement analytics.";
            setError(message);
            showErrorToast(message);
        } finally {
            setLoading(false);
        }
    }, [isOwner, effectiveRange.from, effectiveRange.to, selectedSupplierId]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleSelectPreset = (nextPreset: PresetKey) => {
        setPreset(nextPreset);
        if (nextPreset !== "custom") {
            const { start, end } = getPresetRange(nextPreset);
            setDateRange({
                type:
                    formatISODate(start) === formatISODate(end)
                        ? "single"
                        : "range",
                start,
                end,
            });
        }
    };

    const handleCustomDateChange = (val: DateRangeValue) => {
        setPreset("custom");
        if (val.type === "all") {
            const { start, end } = getPresetRange("ytd");
            setDateRange({ type: "range", start, end });
            return;
        }
        setDateRange(val);
    };

    const handleDrillDownSupplier = (supplierId: string) => {
        const rangeForHistory: DateRangeValue = {
            type:
                effectiveRange.from === effectiveRange.to ? "single" : "range",
            start: dateRange.start ? new Date(dateRange.start) : new Date(),
            end: dateRange.end ? new Date(dateRange.end) : new Date(),
        };

        usePurchaseHistoryStore.setState({
            draftSupplierId: supplierId,
            appliedSupplierId: supplierId,
            draftDateRange: rangeForHistory,
            appliedDateRange: rangeForHistory,
            page: 1,
            hasInitialized: false,
        });
        navigate("/purchase-history");
    };

    const topItemsList = useMemo(() => {
        if (!report) return [];
        return topItemMode === "spend"
            ? report.topItemsBySpend.slice(0, 7)
            : report.topItemsByQty.slice(0, 7);
    }, [report, topItemMode]);

    const maxItemBarValue = useMemo(() => {
        if (topItemsList.length === 0) return 1;
        return Math.max(
            ...topItemsList.map((it) =>
                topItemMode === "spend" ? it.totalSpend : it.totalQty,
            ),
            1,
        );
    }, [topItemsList, topItemMode]);

    const donutSlices = useMemo(() => {
        if (!report || report.topSuppliers.length === 0) return [];
        const top6 = report.topSuppliers.slice(0, 6);
        const others = report.topSuppliers.slice(6);
        const slices = top6.map((s, idx) => ({
            label: s.supplierName,
            value: s.totalSpend,
            pct: s.spendSharePct,
            color: DONUT_COLORS[idx % DONUT_COLORS.length],
        }));

        if (others.length > 0) {
            const otherSpend = others.reduce((a, b) => a + b.totalSpend, 0);
            const otherPct = others.reduce((a, b) => a + b.spendSharePct, 0);
            slices.push({
                label: `Others (${others.length})`,
                value: otherSpend,
                pct: otherPct,
                color: DONUT_COLORS[7],
            });
        }
        return slices;
    }, [report]);

    const supplierFilterLabel = selectedSupplierOption
        ? selectedSupplierOption.name
        : "All Suppliers";

    if (!isOwner) {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="reports-page">
            {/* Global Controls & Filters */}
            <div className="reports-controls-bar">
                <div className="reports-controls-left">
                    <div className="reports-presets" role="group" aria-label="Date range presets">
                        {(
                            [
                                { key: "today", label: "Today" },
                                { key: "week", label: "This Week" },
                                { key: "month", label: "This Month" },
                                { key: "last30", label: "Last 30 Days" },
                                { key: "ytd", label: "YTD" },
                                { key: "custom", label: "Custom" },
                            ] as { key: PresetKey; label: string }[]
                        ).map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                className={`reports-preset-btn${preset === item.key ? " active" : ""}`}
                                onClick={() => handleSelectPreset(item.key)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <DateRangePicker
                        value={dateRange}
                        onChange={handleCustomDateChange}
                        disabled={loading}
                    />

                    <Select<SupplierOption, false>
                        styles={supplierSelectStyles}
                        options={supplierOptions}
                        value={selectedSupplierOption}
                        isClearable
                        isDisabled={loading}
                        placeholder="All Suppliers"
                        noOptionsMessage={() => "No matching supplier"}
                        onChange={(opt) =>
                            setSelectedSupplierId(opt?.value ?? "")
                        }
                        filterOption={(candidate, rawInput) => {
                            const query = rawInput.trim().toLowerCase();
                            if (!query) return true;
                            const queryNoSpaces = query.replace(/\s+/g, "");
                            const { name, rawPhone, formattedPhone } =
                                candidate.data;
                            return (
                                name.toLowerCase().includes(query) ||
                                (rawPhone !== "" &&
                                    rawPhone.includes(queryNoSpaces)) ||
                                (formattedPhone !== "" &&
                                    formattedPhone
                                        .toLowerCase()
                                        .includes(query))
                            );
                        }}
                        formatOptionLabel={(option) => (
                            <div className="ph-supplier-option">
                                <span className="ph-supplier-name">
                                    {option.name}
                                </span>
                                {option.formattedPhone && (
                                    <span className="ph-supplier-phone mono">
                                        {option.formattedPhone}
                                    </span>
                                )}
                            </div>
                        )}
                    />
                </div>

                <div className="reports-controls-right">
                    <button
                        type="button"
                        className="btn bo reports-export-btn"
                        disabled={!report || loading}
                        onClick={() => {
                            if (report) {
                                exportReportCsv(report, supplierFilterLabel);
                                showSuccessToast("CSV report downloaded.");
                            }
                        }}
                    >
                        <Download size={14} />
                        <span>Export CSV</span>
                    </button>

                    <button
                        type="button"
                        className="btn orng reports-export-btn"
                        disabled={!report || loading}
                        onClick={() => {
                            if (report) {
                                exportReportPdfSummary(
                                    report,
                                    supplierFilterLabel,
                                );
                            }
                        }}
                    >
                        <FileText size={14} />
                        <span>Export PDF Summary</span>
                    </button>

                    <RefreshButton
                        disabled={loading}
                        onClickHandler={fetchReport}
                    />
                </div>
            </div>

            {/* Scrollable Analytics Body */}
            <div className="reports-scroll-area">
                {loading && !report ? (
                    <div className="reports-empty">
                        Loading procurement analytics...
                    </div>
                ) : error && !report ? (
                    <div className="reports-empty">{error}</div>
                ) : report ? (
                    <>
                        {/* 5 High-Level Summary KPI Cards */}
                        <div className="reports-kpi-grid">
                            <div className="reports-kpi-card">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Total Procurement Spend
                                    </span>
                                    <span className="reports-kpi-icon">
                                        <Wallet size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    <span className="reports-kpi-unit">LKR</span>
                                    {formatPrice(report.kpis.totalSpend)}
                                </div>
                                <DeltaBadge pct={report.kpis.spendChangePct} />
                            </div>

                            <div className="reports-kpi-card">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Total Paid Bills
                                    </span>
                                    <span className="reports-kpi-icon">
                                        <Receipt size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    {report.kpis.totalBills}
                                </div>
                                <DeltaBadge pct={report.kpis.billsChangePct} />
                            </div>

                            <div className="reports-kpi-card">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Average Bill Value (AOV)
                                    </span>
                                    <span className="reports-kpi-icon">
                                        <TrendingUp size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    <span className="reports-kpi-unit">LKR</span>
                                    {formatPrice(report.kpis.averageOrderValue)}
                                </div>
                                <DeltaBadge pct={report.kpis.aovChangePct} />
                            </div>

                            <div className="reports-kpi-card">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Active Suppliers
                                    </span>
                                    <span className="reports-kpi-icon">
                                        <Users size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    {report.kpis.activeSuppliers}
                                </div>
                                <DeltaBadge
                                    pct={report.kpis.suppliersChangePct}
                                />
                            </div>

                            <div className="reports-kpi-card">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Total Qty Procured
                                    </span>
                                    <span className="reports-kpi-icon">
                                        <Scale size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    {report.kpis.totalQuantity.toFixed(1)}
                                </div>
                                <DeltaBadge pct={report.kpis.qtyChangePct} />
                            </div>

                            <div className="reports-kpi-card reports-kpi-card--teal">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Credit Bills Settled
                                    </span>
                                    <span className="reports-kpi-icon reports-kpi-icon--teal">
                                        <CheckCircle2 size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    {report.kpis.creditBillsSettledCount ?? 0}
                                </div>
                                <div className="reports-kpi-sub mono">
                                    LKR{" "}
                                    {formatPrice(
                                        report.kpis.creditBillsSettledSpend ??
                                            0,
                                    )}
                                </div>
                                <DeltaBadge
                                    pct={
                                        report.kpis
                                            .creditSettledCountChangePct ?? 0
                                    }
                                />
                            </div>

                            <div className="reports-kpi-card reports-kpi-card--amber">
                                <div className="reports-kpi-top">
                                    <span className="reports-kpi-label">
                                        Unpaid Credit Total
                                    </span>
                                    <span className="reports-kpi-icon reports-kpi-icon--amber">
                                        <Clock size={16} />
                                    </span>
                                </div>
                                <div className="reports-kpi-value mono">
                                    <span className="reports-kpi-unit">LKR</span>
                                    {formatPrice(
                                        report.kpis.unpaidCreditTotal ?? 0,
                                    )}
                                </div>
                                <div className="reports-kpi-sub">
                                    {report.kpis.unpaidCreditCount ?? 0}{" "}
                                    {(report.kpis.unpaidCreditCount ?? 0) === 1
                                        ? "unpaid bill"
                                        : "unpaid bills"}{" "}
                                    pending
                                </div>
                            </div>
                        </div>

                        {/* 4 Clean Flat Analytical Visuals */}
                        <div className="reports-charts-grid">
                            {/* 1. Spend Trends Over Time */}
                            <div className="reports-panel">
                                <div className="reports-panel-header">
                                    <div className="reports-panel-title-wrap">
                                        <span className="reports-panel-title">
                                            <BarChart3
                                                size={16}
                                                color="#fd6100"
                                            />
                                            <span>Spend Trends Over Time</span>
                                        </span>
                                        <span className="reports-panel-sub">
                                            Grouped by {report.range.granularity}{" "}
                                            ({report.range.from} to{" "}
                                            {report.range.to})
                                        </span>
                                    </div>
                                </div>
                                <div className="reports-panel-body">
                                    <SpendTrendChart data={report.spendTrend} />
                                </div>
                            </div>

                            {/* 2. Top Procured Items */}
                            <div className="reports-panel">
                                <div className="reports-panel-header">
                                    <div className="reports-panel-title-wrap">
                                        <span className="reports-panel-title">
                                            <Package
                                                size={16}
                                                color="#fd6100"
                                            />
                                            <span>Top Procured Items</span>
                                        </span>
                                        <span className="reports-panel-sub">
                                            {topItemMode === "spend"
                                                ? "Ranked by total spend & budget share"
                                                : "Ranked by total volume purchased"}
                                        </span>
                                    </div>

                                    <div className="reports-toggle-group">
                                        <button
                                            type="button"
                                            className={`reports-toggle-btn${topItemMode === "spend" ? " active" : ""}`}
                                            onClick={() =>
                                                setTopItemMode("spend")
                                            }
                                        >
                                            By Spend
                                        </button>
                                        <button
                                            type="button"
                                            className={`reports-toggle-btn${topItemMode === "qty" ? " active" : ""}`}
                                            onClick={() =>
                                                setTopItemMode("qty")
                                            }
                                        >
                                            By Quantity
                                        </button>
                                    </div>
                                </div>

                                <div className="reports-panel-body">
                                    {topItemsList.length === 0 ? (
                                        <div className="reports-empty">
                                            No items procured in this period.
                                        </div>
                                    ) : (
                                        <div className="top-items-list">
                                            {topItemsList.map((it) => {
                                                const val =
                                                    topItemMode === "spend"
                                                        ? it.totalSpend
                                                        : it.totalQty;
                                                const barPct = Math.max(
                                                    3,
                                                    (val / maxItemBarValue) *
                                                        100,
                                                );
                                                return (
                                                    <div
                                                        key={it.itemId}
                                                        className="top-item-row"
                                                    >
                                                        <div className="top-item-meta">
                                                            <span
                                                                className="top-item-name"
                                                                title={
                                                                    it.itemName
                                                                }
                                                            >
                                                                {it.itemName}
                                                            </span>
                                                            <span className="top-item-val mono">
                                                                {topItemMode ===
                                                                "spend"
                                                                    ? `LKR ${formatPrice(it.totalSpend)}`
                                                                    : it.totalQty.toFixed(
                                                                          1,
                                                                      )}
                                                                <span className="top-item-share">
                                                                    (
                                                                    {it.spendSharePct.toFixed(
                                                                        1,
                                                                    )}
                                                                    %)
                                                                </span>
                                                            </span>
                                                        </div>
                                                        <div className="top-item-track">
                                                            <div
                                                                className={`top-item-fill${topItemMode === "qty" ? " top-item-fill--qty" : ""}`}
                                                                style={{
                                                                    width: `${barPct}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 3. Top Suppliers / Spend Dependency */}
                            <div className="reports-panel">
                                <div className="reports-panel-header">
                                    <div className="reports-panel-title-wrap">
                                        <span className="reports-panel-title">
                                            <PieChart
                                                size={16}
                                                color="#fd6100"
                                            />
                                            <span>
                                                Top Suppliers &amp; Spend Share
                                            </span>
                                        </span>
                                        <span className="reports-panel-sub">
                                            Vendor concentration with Purchase
                                            History drill-down
                                        </span>
                                    </div>
                                </div>

                                <div className="reports-panel-body">
                                    {report.topSuppliers.length === 0 ? (
                                        <div className="reports-empty">
                                            No supplier purchases in this
                                            period.
                                        </div>
                                    ) : (
                                        <div className="suppliers-split">
                                            <SupplierDonutChart
                                                slices={donutSlices}
                                                totalSpend={
                                                    report.kpis.totalSpend
                                                }
                                            />

                                            <div className="supplier-rank-list">
                                                {report.topSuppliers
                                                    .slice(0, 6)
                                                    .map((sup, idx) => (
                                                        <div
                                                            key={sup.supplierId}
                                                            className="supplier-rank-row"
                                                        >
                                                            <div className="supplier-rank-left">
                                                                <span
                                                                    className="supplier-color-dot"
                                                                    style={{
                                                                        backgroundColor:
                                                                            DONUT_COLORS[
                                                                                idx %
                                                                                    DONUT_COLORS.length
                                                                            ],
                                                                    }}
                                                                />
                                                                <div
                                                                    style={{
                                                                        minWidth: 0,
                                                                    }}
                                                                >
                                                                    <div className="supplier-rank-name">
                                                                        {
                                                                            sup.supplierName
                                                                        }
                                                                    </div>
                                                                    <div className="supplier-rank-bills">
                                                                        {
                                                                            sup.billCount
                                                                        }{" "}
                                                                        {sup.billCount ===
                                                                        1
                                                                            ? "bill"
                                                                            : "bills"}{" "}
                                                                        &bull;{" "}
                                                                        {sup.spendSharePct.toFixed(
                                                                            1,
                                                                        )}
                                                                        %
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="supplier-rank-right">
                                                                <span className="supplier-rank-spend mono">
                                                                    {formatPrice(
                                                                        sup.totalSpend,
                                                                    )}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    className="supplier-drilldown-btn"
                                                                    title="View bills for this supplier in Purchase History"
                                                                    onClick={() =>
                                                                        handleDrillDownSupplier(
                                                                            sup.supplierId,
                                                                        )
                                                                    }
                                                                >
                                                                    <span>
                                                                        View
                                                                        Bills
                                                                    </span>
                                                                    <ExternalLink
                                                                        size={
                                                                            11
                                                                        }
                                                                    />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 4. Price Variance / Inflation Tracking */}
                            <div className="reports-panel">
                                <div className="reports-panel-header">
                                    <div className="reports-panel-title-wrap">
                                        <span className="reports-panel-title">
                                            <Activity
                                                size={16}
                                                color="#fd6100"
                                            />
                                            <span>
                                                Price Variance &amp; Inflation
                                                Tracking
                                            </span>
                                        </span>
                                        <span className="reports-panel-sub">
                                            Items with highest unit price
                                            fluctuation over the period
                                        </span>
                                    </div>
                                </div>

                                <div className="reports-panel-body">
                                    {report.priceVariance.length === 0 ? (
                                        <div className="reports-empty">
                                            No price fluctuation data for this
                                            period.
                                        </div>
                                    ) : (
                                        <table className="variance-table">
                                            <thead>
                                                <tr>
                                                    <th>Item</th>
                                                    <th className="num">
                                                        Default
                                                    </th>
                                                    <th className="num">
                                                        Min – Max
                                                    </th>
                                                    <th className="num">Avg</th>
                                                    <th className="num">
                                                        Trend
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {report.priceVariance
                                                    .slice(0, 7)
                                                    .map((pv) => (
                                                        <tr key={pv.itemId}>
                                                            <td>
                                                                {pv.itemName}
                                                            </td>
                                                            <td className="num mono">
                                                                {pv.currentDefaultPrice !==
                                                                null
                                                                    ? formatPrice(
                                                                          pv.currentDefaultPrice,
                                                                      )
                                                                    : "—"}
                                                            </td>
                                                            <td className="num mono">
                                                                {formatPrice(
                                                                    pv.minBilledPrice,
                                                                )}{" "}
                                                                –{" "}
                                                                {formatPrice(
                                                                    pv.maxBilledPrice,
                                                                )}
                                                            </td>
                                                            <td className="num mono">
                                                                {formatPrice(
                                                                    pv.avgBilledPrice,
                                                                )}
                                                            </td>
                                                            <td className="num">
                                                                <span
                                                                    className={`variance-pill ${
                                                                        pv.priceChangePct >
                                                                        0
                                                                            ? "variance-pill--up"
                                                                            : pv.priceChangePct <
                                                                                0
                                                                              ? "variance-pill--down"
                                                                              : "variance-pill--flat"
                                                                    }`}
                                                                >
                                                                    {pv.priceChangePct >
                                                                    0 ? (
                                                                        <ArrowUpRight
                                                                            size={
                                                                                12
                                                                            }
                                                                        />
                                                                    ) : pv.priceChangePct <
                                                                      0 ? (
                                                                        <ArrowDownRight
                                                                            size={
                                                                                12
                                                                            }
                                                                        />
                                                                    ) : (
                                                                        <Minus
                                                                            size={
                                                                                12
                                                                            }
                                                                        />
                                                                    )}
                                                                    <span>
                                                                        {pv.priceChangePct >
                                                                        0
                                                                            ? "+"
                                                                            : ""}
                                                                        {pv.priceChangePct.toFixed(
                                                                            1,
                                                                        )}
                                                                        %
                                                                    </span>
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    );
}

export default Reports;
