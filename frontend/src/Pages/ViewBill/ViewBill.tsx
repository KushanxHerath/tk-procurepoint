import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Banknote, CheckCircle2, Clock, Printer } from "lucide-react";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import SettleCreditModal from "../../Modals/SettleCreditModal/SettleCreditModal";
import { getSingleBillById } from "../../services/billService";
import { useSupplierStore } from "../../stores/supplierStore";
import { useItemStore } from "../../stores/itemStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";
import { useCreditPurchasesStore } from "../../stores/creditPurchasesStore";
import { usePurchaseHistoryStore } from "../../stores/purchaseHistoryStore";
import { showSuccessToast } from "../../stores/toastStore";
import type { BillResponse } from "../../types/billTypes";
import {
    calculateBillTotal,
    formatDate,
    formatFlooredQty,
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
    const callerCanSettle = usePermissionStore((state) =>
        state.can("settleCreditPurchase"),
    );

    const [bill, setBill] = useState<BillResponse | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [showSettleModal, setShowSettleModal] = useState<boolean>(false);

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

    document.title = `View Bill - ${bill?.billId}`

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

    const purchaseType = bill?.purchaseType || "Cash";
    const isPaid = bill?.isPaid !== false;
    const isUnpaidCredit = purchaseType === "Credit" && !isPaid;

    const triggerPrintBill = async (
        targetBill: BillResponse,
        isCopy: boolean,
    ) => {
        const matched = suppliers.find((s) => s._id === targetBill.supplier_id);
        const res = await usePrintConfigStore.getState().printInvoice(
            {
                billId: targetBill.billId,
                supplierName: targetBill.supplierName,
                supplierContactNo:
                    targetBill.supplierContactNo || matched?.contactNo || "",
                purchaseType: targetBill.purchaseType || "Cash",
                isPaid: targetBill.isPaid !== false,
                issuedAt: targetBill.issuedAt || targetBill.createdAt,
                createdAt: targetBill.createdAt,
                billRows: targetBill.billRows,
                total: targetBill.total,
            },
            { isCopy },
        );
        if (res.method === "qz") {
            showSuccessToast(
                isCopy
                    ? "Duplicate copy sent to printer via QZ Tray."
                    : "Paid credit receipt sent to printer via QZ Tray.",
            );
        }
    };

    const descriptionInfo = useMemo(() => {
        if (!bill) return null;
        if (purchaseType === "Credit") {
            const issuedStr = formatDate(bill.issuedAt || bill.createdAt);
            if (!isPaid) {
                return {
                    variant: "credit-unpaid" as const,
                    text: `This is a credit purchase purchased on ${issuedStr} and not paid yet.`,
                };
            }
            const paidStr = formatDate(bill.createdAt);
            return {
                variant: "credit-paid" as const,
                text: `This is a credit purchase purchased on ${issuedStr} and paid on ${paidStr}.`,
            };
        }
        return {
            variant: "cash" as const,
            text: `This is a cash purchase purchased on ${formatDate(bill.createdAt)}.`,
        };
    }, [bill, purchaseType, isPaid]);

    return (
        <>
            {showSettleModal && bill && (
                <SettleCreditModal
                    billId={bill.billId}
                    billDbId={bill._id}
                    supplierName={bill.supplierName}
                    total={grandTotal}
                    callerCanSettle={callerCanSettle}
                    onClose={() => setShowSettleModal(false)}
                    onSettled={async (settledBill) => {
                        setShowSettleModal(false);
                        setBill(settledBill);
                        useCreditPurchasesStore.setState({
                            hasInitialized: false,
                        });
                        usePurchaseHistoryStore.setState({
                            hasInitialized: false,
                        });
                        showSuccessToast(
                            "Credit purchase marked as PAID successfully.",
                        );
                        await triggerPrintBill(settledBill, false);
                    }}
                />
            )}

            <ButtonList>
                <div className="vb-header-info">
                    <div className="vb-header-item">
                        <span className="vb-header-label">Invoice ID:</span>
                        <span className="vb-header-value mono bill-id-text">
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
                </div>

                {bill && (
                    <div className="vb-header-actions">
                        {isUnpaidCredit ? (
                            <>
                                <button
                                    type="button"
                                    className="btn bo"
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        whiteSpace: "nowrap",
                                    }}
                                    onClick={() => triggerPrintBill(bill, true)}
                                >
                                    <Printer size={15} />
                                    <span>Print Copy</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn orng"
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "7px",
                                        whiteSpace: "nowrap",
                                    }}
                                    onClick={() => setShowSettleModal(true)}
                                >
                                    <Banknote size={16} />
                                    <span>Pay and Print</span>
                                </button>
                            </>
                        ) : (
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
                                onClick={() => triggerPrintBill(bill, true)}
                            >
                                <Printer size={15} />
                                <span>Print Receipt Copy</span>
                            </button>
                        )}
                    </div>
                )}
            </ButtonList>

            {descriptionInfo && (
                <div
                    className={`vb-description-box vb-description-box--${descriptionInfo.variant}`}
                >
                    {descriptionInfo.variant === "credit-unpaid" ? (
                        <Clock size={16} />
                    ) : (
                        <CheckCircle2 size={16} />
                    )}
                    <span>{descriptionInfo.text}</span>
                </div>
            )}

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
                            const latex =
                                row.parametricData?.parametricKey ===
                                    "RUBBER_LATEX"
                                    ? row.parametricData
                                    : null;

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
                                        className="row al vb-item-col"
                                        style={{ flexGrow: 1 }}
                                    >
                                        <span>{displayName}</span>
                                        {latex && (
                                            <div className="vb-latex-strip mono">
                                                Gross:{" "}
                                                {formatFlooredQty(
                                                    latex.grossWeight,
                                                )}{" "}
                                                kg &bull; Tare:{" "}
                                                {latex.tareWeight !== null &&
                                                    latex.tareWeight !== undefined
                                                    ? `${formatFlooredQty(latex.tareWeight)} kg`
                                                    : "Pending"}{" "}
                                                &bull; Latex Mass:{" "}
                                                {formatFlooredQty(
                                                    latex.latexMass,
                                                )}{" "}
                                                kg &bull; Metrolac:{" "}
                                                {latex.metrolacReading ??
                                                    "Pending"}{" "}
                                                (DRC{" "}
                                                {latex.drcFactor?.toFixed(2) ??
                                                    "—"}
                                                )
                                                &bull; Dry Mass:{" "}
                                                {formatFlooredQty(
                                                    latex.totalDryMass,
                                                )}{" "}
                                                kg
                                            </div>
                                        )}
                                    </div>

                                    <div
                                        className="row ac"
                                        style={{ flexGrow: 0, width: "150px" }}
                                    >
                                        {latex
                                            ? `${formatFlooredQty(latex.totalDryMass)} kg (dry)`
                                            : row.qty}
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
