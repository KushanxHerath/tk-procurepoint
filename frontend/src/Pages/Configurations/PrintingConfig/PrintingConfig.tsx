import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import {
    Check,
    Download,
    Eye,
    FileText,
    Printer,
    RefreshCw,
    Wifi,
} from "lucide-react";
import { usePrintConfigStore } from "../../../stores/printConfigStore";
import {
    INVOICE_FORMATS,
    getInvoiceFormatById,
    type PrintableInvoiceData,
} from "../../../printing/invoiceFormats";
import { createUnifiedSelectStyles } from "../../../utility/selectStyles";
import { showInfoToast, showSuccessToast } from "./printingToastHelpers";
import "./PrintingConfig.css";

interface PrinterOption {
    value: string;
    label: string;
}

const printerSelectStyles = createUnifiedSelectStyles<PrinterOption>({
    width: "100%",
});

const SAMPLE_PREVIEW_BILL: PrintableInvoiceData = {
    billId: "201126-TK89X",
    supplierName: "Unknown",
    supplierContactNo: "070 000 0000",
    createdAt: new Date().toISOString(),
    billRows: [
        {
            item_id: "sample-1",
            itemName: "Rubber | රබර්",
            qty: 42.5,
            billedUPrice: 600,
        },
        {
            item_id: "sample-2",
            itemName: "Ottapalu | ඔට්ටපාලු",
            qty: 18.0,
            billedUPrice: 480,
        },
        {
            item_id: "sample-3",
            itemName: "Coconut midrib | පොල් ඉරටු",
            qty: 35.25,
            billedUPrice: 150,
        },
    ],
};

function PrintingConfig() {
    const qzConnected = usePrintConfigStore((state) => state.qzConnected);
    const qzChecking = usePrintConfigStore((state) => state.qzChecking);
    const qzVersion = usePrintConfigStore((state) => state.qzVersion);
    const printers = usePrintConfigStore((state) => state.printers);
    const selectedPrinter = usePrintConfigStore(
        (state) => state.selectedPrinter,
    );
    const selectedFormatId = usePrintConfigStore(
        (state) => state.selectedFormatId,
    );

    const checkQzConnection = usePrintConfigStore(
        (state) => state.checkQzConnection,
    );
    const refreshPrinters = usePrintConfigStore(
        (state) => state.refreshPrinters,
    );
    const setSelectedPrinter = usePrintConfigStore(
        (state) => state.setSelectedPrinter,
    );
    const setSelectedFormatId = usePrintConfigStore(
        (state) => state.setSelectedFormatId,
    );
    const printInvoice = usePrintConfigStore((state) => state.printInvoice);

    const [previewAsCopy, setPreviewAsCopy] = useState(false);
    const [previewCreditMode, setPreviewCreditMode] = useState<
        "cash" | "credit-unpaid" | "credit-paid"
    >("cash");
    const [testPrinting, setTestPrinting] = useState(false);

    useEffect(() => {
        checkQzConnection();
    }, [checkQzConnection]);

    const printerOptions = useMemo<PrinterOption[]>(() => {
        const set = new Set<string>(printers);
        if (selectedPrinter) set.add(selectedPrinter);
        return Array.from(set).map((p) => ({ value: p, label: p }));
    }, [printers, selectedPrinter]);

    const selectedPrinterOption = useMemo<PrinterOption | null>(() => {
        if (!selectedPrinter) return null;
        return { value: selectedPrinter, label: selectedPrinter };
    }, [selectedPrinter]);

    const activeFormat = useMemo(
        () => getInvoiceFormatById(selectedFormatId),
        [selectedFormatId],
    );

    const previewBill = useMemo<PrintableInvoiceData>(() => {
        const nowIso = new Date().toISOString();
        const issuedIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
        if (previewCreditMode === "cash") {
            return {
                ...SAMPLE_PREVIEW_BILL,
                purchaseType: "Cash",
                isPaid: true,
                createdAt: nowIso,
            };
        }
        return {
            ...SAMPLE_PREVIEW_BILL,
            purchaseType: "Credit",
            isPaid: previewCreditMode === "credit-paid",
            issuedAt: issuedIso,
            createdAt: nowIso,
        };
    }, [previewCreditMode]);

    const previewHtml = useMemo(() => {
        return activeFormat.renderHtml(previewBill, {
            isCopy: previewAsCopy,
        });
    }, [activeFormat, previewBill, previewAsCopy]);

    const handleReconnectQz = async () => {
        const connected = await checkQzConnection();
        if (connected) {
            showSuccessToast("Connected to QZ Tray successfully.");
        } else {
            showInfoToast(
                "QZ Tray is offline. Ensure QZ Tray 2.3.0+1 is running on this computer.",
            );
        }
    };

    const handleTestPrint = async () => {
        setTestPrinting(true);
        try {
            const result = await printInvoice(previewBill, {
                isCopy: previewAsCopy,
            });
            if (result.method === "qz") {
                showSuccessToast(
                    `Sample invoice sent directly to ${selectedPrinter || "default printer"} via QZ Tray.`,
                );
            } else {
                showInfoToast(
                    "QZ Tray direct print unavailable — opened browser print dialog.",
                );
            }
        } finally {
            setTestPrinting(false);
        }
    };

    return (
        <div className="printing-config-page">
            {/* LEFT COLUMN: QZ TRAY, PRINTER & FORMAT SELECTION */}
            <div className="pc-left-stack">
                {/* 1. QZ Tray Connection Card */}
                <div className="pc-card">
                    <div className="pc-card-header">
                        <span className="pc-card-title">
                            <Wifi size={17} color="#fd6100" />
                            <span>QZ Tray Direct Printing Client</span>
                        </span>
                        {qzVersion && qzConnected && (
                            <span
                                className="mono"
                                style={{
                                    fontSize: "12px",
                                    color: "#166534",
                                    fontWeight: 600,
                                }}
                            >
                                v{qzVersion}
                            </span>
                        )}
                    </div>

                    <div className="pc-card-body">
                        <div
                            className={`pc-qz-status-box ${
                                qzConnected
                                    ? "pc-qz-status-box--ready"
                                    : "pc-qz-status-box--offline"
                            }`}
                        >
                            <div className="pc-qz-status-left">
                                <span className="pc-qz-indicator-dot" />
                                <div>
                                    <div className="pc-qz-status-title">
                                        {qzConnected
                                            ? "Printing Client Ready"
                                            : "Printing Client Offline"}
                                    </div>
                                    <div className="pc-qz-status-sub">
                                        {qzConnected
                                            ? "Direct silent printing is active"
                                            : "Fallback browser print dialog will be used"}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pc-btn-row">
                            <button
                                type="button"
                                className="btn orng"
                                disabled={qzChecking}
                                onClick={handleReconnectQz}
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontSize: "13.5px",
                                }}
                            >
                                <RefreshCw size={14} />
                                <span>
                                    {qzChecking
                                        ? "Checking..."
                                        : qzConnected
                                          ? "Refresh Connection"
                                          : "Connect QZ Tray"}
                                </span>
                            </button>

                            <a
                                href="http://localhost:5000/api/qz/certificate?download=1"
                                download="tk-procurepoint-qz-cert.pem"
                                className="btn bo"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontSize: "13.5px",
                                    textDecoration: "none",
                                }}
                            >
                                <Download size={14} />
                                <span>Download QZ Certificate</span>
                            </a>
                        </div>

                        <p className="pc-hint-text">
                            To print without QZ Tray pop-up prompts, download
                            the certificate above and import it once in{" "}
                            <strong>
                                QZ Tray &rarr; Advanced &rarr; Site Manager
                                &rarr; + (Browse)
                            </strong>
                            .
                        </p>
                    </div>
                </div>

                {/* 2. Printer Selection Card */}
                <div className="pc-card">
                    <div className="pc-card-header">
                        <span className="pc-card-title">
                            <Printer size={17} color="#fd6100" />
                            <span>Target Printer Selection</span>
                        </span>
                        <button
                            type="button"
                            className="btn bo"
                            style={{ padding: "3px 9px", fontSize: "12px" }}
                            disabled={!qzConnected}
                            onClick={async () => {
                                const list = await refreshPrinters();
                                showInfoToast(
                                    `Found ${list.length} printer(s) via QZ Tray.`,
                                );
                            }}
                        >
                            Detect Printers
                        </button>
                    </div>

                    <div className="pc-card-body">
                        <div className="pc-field-group">
                            <label className="pc-field-label">
                                Select Detected Printer
                            </label>
                            <Select<PrinterOption, false>
                                styles={printerSelectStyles}
                                options={printerOptions}
                                value={selectedPrinterOption}
                                isClearable
                                placeholder={
                                    qzConnected
                                        ? "Select an installed printer (or use OS default)"
                                        : "Connect QZ Tray to list installed printers"
                                }
                                noOptionsMessage={() =>
                                    "No printers detected from QZ Tray"
                                }
                                onChange={(opt) =>
                                    setSelectedPrinter(opt?.value ?? "")
                                }
                            />
                        </div>

                        <div className="pc-field-group">
                            <label
                                htmlFor="pc-manual-printer"
                                className="pc-field-label"
                            >
                                Or Type Printer Name Manually
                            </label>
                            <input
                                id="pc-manual-printer"
                                type="text"
                                className="pc-text-input"
                                placeholder="Leave empty to use system default printer"
                                value={selectedPrinter}
                                onChange={(e) =>
                                    setSelectedPrinter(e.target.value)
                                }
                            />
                        </div>
                    </div>
                </div>

                {/* 3. Invoice Format Selector Card */}
                <div className="pc-card">
                    <div className="pc-card-header">
                        <span className="pc-card-title">
                            <FileText size={17} color="#fd6100" />
                            <span>Invoice Printing Format</span>
                        </span>
                    </div>

                    <div className="pc-card-body">
                        <div className="pc-formats-list">
                            {INVOICE_FORMATS.map((fmt) => {
                                const isSelected = fmt.id === activeFormat.id;
                                return (
                                    <button
                                        key={fmt.id}
                                        type="button"
                                        className={`pc-format-option${isSelected ? " active" : ""}`}
                                        onClick={() => {
                                            setSelectedFormatId(fmt.id);
                                            showSuccessToast(
                                                `Selected "${fmt.name}" as active invoice format.`,
                                            );
                                        }}
                                    >
                                        <div className="pc-format-info">
                                            <div className="pc-format-title-row">
                                                <span className="pc-format-name">
                                                    {fmt.name}
                                                </span>
                                                <span className="pc-format-badge">
                                                    {fmt.paperSizeLabel}
                                                </span>
                                                {fmt.isDefault && (
                                                    <span
                                                        className="pc-format-badge"
                                                        style={{
                                                            backgroundColor:
                                                                "#e0f2fe",
                                                            color: "#0369a1",
                                                        }}
                                                    >
                                                        Default
                                                    </span>
                                                )}
                                            </div>
                                            <p className="pc-format-desc">
                                                {fmt.description}
                                            </p>
                                        </div>

                                        {isSelected && (
                                            <span
                                                style={{
                                                    width: "22px",
                                                    height: "22px",
                                                    borderRadius: "50%",
                                                    backgroundColor: "#fd6100",
                                                    color: "#ffffff",
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <Check
                                                    size={13}
                                                    strokeWidth={3}
                                                />
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT COLUMN: LIVE INVOICE PREVIEW & TEST PRINT */}
            <div className="pc-card pc-preview-card">
                <div className="pc-card-header">
                    <span className="pc-card-title">
                        <Eye size={17} color="#fd6100" />
                        <span>Live Format Preview: {activeFormat.name}</span>
                    </span>

                    <div className="pc-btn-row">
                        <button
                            type="button"
                            className="btn bo"
                            style={{ padding: "4px 10px", fontSize: "12.5px" }}
                            onClick={() =>
                                setPreviewCreditMode((prev) =>
                                    prev === "cash"
                                        ? "credit-unpaid"
                                        : prev === "credit-unpaid"
                                          ? "credit-paid"
                                          : "cash",
                                )
                            }
                        >
                            {previewCreditMode === "cash"
                                ? "Type: Cash"
                                : previewCreditMode === "credit-unpaid"
                                  ? "Type: Credit (Unpaid)"
                                  : "Type: Credit (Paid)"}
                        </button>

                        <button
                            type="button"
                            className="btn bo"
                            style={{ padding: "4px 10px", fontSize: "12.5px" }}
                            onClick={() => setPreviewAsCopy((p) => !p)}
                        >
                            {previewAsCopy
                                ? "Showing: Duplicate Copy"
                                : "Showing: Original Receipt"}
                        </button>

                        <button
                            type="button"
                            className="btn orng"
                            style={{
                                padding: "4px 12px",
                                fontSize: "13px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                            }}
                            disabled={testPrinting}
                            onClick={handleTestPrint}
                        >
                            <Printer size={14} />
                            <span>
                                {testPrinting ? "Printing..." : "Test Print"}
                            </span>
                        </button>
                    </div>
                </div>

                <div className="pc-preview-body">
                    <iframe
                        title="Invoice Format Preview"
                        className="pc-preview-iframe"
                        srcDoc={previewHtml}
                    />
                </div>
            </div>
        </div>
    );
}

export default PrintingConfig;
