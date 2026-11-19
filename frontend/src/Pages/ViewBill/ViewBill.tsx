import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Printer } from "lucide-react";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import { getSingleBillById } from "../../services/billService";
import { useSupplierStore } from "../../stores/supplierStore";
import { useItemStore } from "../../stores/itemStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";
import { showSuccessToast } from "../../stores/toastStore";
import type { BillResponse } from "../../types/billTypes";
import {
    calculateBillTotal,
    formatDate,
    formatPhoneNumber,
    formatPrice,
    formatRowNumber,
} from "../../utility/formatting";
import "../POB/POB.css";
import "./ViewBill.css";

const VIEW_BILL_COLUMNS: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
];

function ViewBill() {
    const { billId: paramBillId } = useParams<{ billId?: string }>();
    const [searchParams] = useSearchParams();

    const identifier =
        paramBillId ||
        searchParams.get("billId") ||
        searchParams.get("id") ||
        "";

    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);

    const [bill, setBill] = useState<BillResponse | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!identifier) {
            setError("No invoice ID provided.");
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);

        getSingleBillById(identifier)
            .then((response) => {
                if (!cancelled) {
                    setBill(response.data);
                    setLoading(false);
                }
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    let message = "Failed to load invoice.";
                    if (axios.isAxiosError(err)) {
                        message =
                            err.response?.data?.message ||
                            err.message ||
                            message;
                    } else if (err instanceof Error) {
                        message = err.message;
                    }
                    setError(message);
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [identifier]);

    const supplierPhone = useMemo(() => {
        if (!bill) return "";
        if (bill.supplierContactNo) {
            return formatPhoneNumber(bill.supplierContactNo);
        }
        const matched = suppliers.find((s) => s._id === bill.supplier_id);
        return matched?.contactNo ? formatPhoneNumber(matched.contactNo) : "";
    }, [bill, suppliers]);

    const grandTotal = useMemo(() => {
        if (!bill) return 0;
        return calculateBillTotal(bill.billRows, bill.total);
    }, [bill]);

    return (
        <>
            <ButtonList>
                <div className="vb-header-info">
                    <div className="vb-header-item">
                        <span className="vb-header-label">Invoice ID:</span>
                        <span className="vb-header-value mono">
                            {bill?.billId || identifier || "—"}
                        </span>
                    </div>

                    <div className="vb-header-item">
                        <span className="vb-header-label">Supplier:</span>
                        <span className="vb-header-value">
                            {bill?.supplierName || "—"}
                            {supplierPhone && (
                                <span className="vb-supplier-phone mono">
                                    ({supplierPhone})
                                </span>
                            )}
                        </span>
                    </div>

                    {bill?.createdAt && (
                        <div className="vb-header-item">
                            <span className="vb-header-label">Paid On:</span>
                            <span className="vb-header-value">
                                {formatDate(bill.createdAt)}
                            </span>
                        </div>
                    )}
                </div>

                {bill && (
                    <button
                        type="button"
                        className="btn orng"
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "7px",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                        }}
                        onClick={async () => {
                            const matched = suppliers.find(
                                (s) => s._id === bill.supplier_id,
                            );
                            const res = await usePrintConfigStore
                                .getState()
                                .printInvoice(
                                    {
                                        billId: bill.billId,
                                        supplierName: bill.supplierName,
                                        supplierContactNo:
                                            bill.supplierContactNo ||
                                            matched?.contactNo ||
                                            "",
                                        createdAt: bill.createdAt,
                                        billRows: bill.billRows,
                                        total: bill.total,
                                    },
                                    { isCopy: true },
                                );
                            if (res.method === "qz") {
                                showSuccessToast(
                                    "Duplicate copy sent to printer via QZ Tray.",
                                );
                            }
                        }}
                    >
                        <Printer size={15} />
                        <span>Print Receipt Copy</span>
                    </button>
                )}
            </ButtonList>

            <div className="container-table vb-table-container">
                <TableHeader columns={VIEW_BILL_COLUMNS} />

                <div className="vb-table-body">
                    {loading ? (
                        <div className="vb-state-box" role="status">
                            <p className="vb-state-text">Loading invoice...</p>
                        </div>
                    ) : error || !bill ? (
                        <div className="vb-state-box" role="alert">
                            <p className="vb-state-text">
                                {error || "Invoice not found."}
                            </p>
                        </div>
                    ) : (
                        bill.billRows.map((row, index) => {
                            const lineTotal =
                                (Number(row.qty) || 0) *
                                (Number(row.billedUPrice) || 0);
                            const displayName =
                                row.itemName ||
                                items.find((item) => item._id === row.item_id)
                                    ?.name ||
                                "";

                            return (
                                <div
                                    key={`${row.item_id}-${index}`}
                                    className="container-tr"
                                >
                                    <div
                                        className="row al mono"
                                        style={{ flexGrow: 0, width: "65px" }}
                                    >
                                        {formatRowNumber(index + 1)}
                                    </div>

                                    <div
                                        className="row al"
                                        style={{ flexGrow: 1 }}
                                    >
                                        {displayName}
                                    </div>

                                    <div
                                        className="row ac"
                                        style={{ flexGrow: 0, width: "150px" }}
                                    >
                                        {row.qty}
                                    </div>

                                    <div
                                        className="row ac"
                                        style={{ flexGrow: 0, width: "150px" }}
                                    >
                                        {formatPrice(row.billedUPrice)}
                                    </div>

                                    <div
                                        className="row ar"
                                        style={{ flexGrow: 0, width: "200px" }}
                                    >
                                        {formatPrice(lineTotal)}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="div-total orng">
                    GRAND TOTAL : {formatPrice(grandTotal)}
                </div>
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {bill?.billRows?.length ?? 0}{" "}
                    {(bill?.billRows?.length ?? 0) === 1 ? "item" : "items"} in
                    invoice
                </div>
            </div>
        </>
    );
}

export default ViewBill;
