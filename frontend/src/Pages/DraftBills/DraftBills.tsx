import { useState } from "react";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./DraftBills.css";
import {
    addDraftBill,
    deleteDraftBill,
    getAllDraftBills,
} from "../../stores/draftBills";
import type { Item } from "../../types/types";
import { useItemStore } from "../../stores/itemStore";
import {
    floorToTwoDecimals,
    formatDraftLastModified,
    formatFlooredQty,
    formatPrice,
    formatRowNumber,
    getSinhalaName,
    roundToTwoDecimals,
} from "../../utility/formatting";
import type {
    BillRowToCreate,
    BillToCreate,
    PurchaseType,
} from "../../types/billTypes";
import DeleteButton from "../../Components/DeleteButton/DeleteButton";
import EditButton from "../../Components/EditButton/EditButton";
import DeleteDraftBillModal from "../../Modals/DeleteDraftBillModal/DeleteDraftBillModal";
import { generateEmptyBill, useBillStore } from "../../stores/billStore";
import { useNavigate } from "react-router-dom";
import { isEqual } from "lodash";

interface DraftBillRowProps {
    rowNo: number;
    billId: string;
    purchaseType?: PurchaseType;
    billRows: BillRowToCreate[];
    supplierName: string;
    createdOn?: string;
    lastModified?: string;
    items: Item[];
    onEditRow: (billId: string) => void;
    onDeleteRow: (billId: string) => void;
}

function DraftBillRow(props: DraftBillRowProps) {
    function generateBillDescription(): string {
        const billRows = props.billRows;
        return billRows
            .map((row) => {
                const rawName =
                    row.itemName ||
                    props.items.find((item) => item._id === row.item_id)
                        ?.name ||
                    "";
                const sinhalaName = getSinhalaName(rawName);
                const latex = row.parametricData;
                if (latex?.parametricKey === "RUBBER_LATEX") {
                    if (latex.tareWeight === null || latex.tareWeight === undefined) {
                        return `${sinhalaName} (Gross ${formatFlooredQty(latex.grossWeight)}kg, Tare pending)`;
                    }
                    if (latex.metrolacReading === null) {
                        return `${sinhalaName} ${formatFlooredQty(latex.latexMass)}kg latex (Metrolac pending)`;
                    }
                    return `${sinhalaName} ${formatFlooredQty(latex.totalDryMass)}kg dry (${formatFlooredQty(latex.latexMass)}kg @ M:${latex.metrolacReading})`;
                }
                return `${sinhalaName} ${formatFlooredQty(row.qty)}`;
            })
            .join(", ");
    }

    const description = generateBillDescription();

    return (
        <div className="container-tr">
            <div
                className="row al mono"
                style={{ width: "65px", flexGrow: 0 }}
            >
                {formatRowNumber(props.rowNo)}
            </div>
            <div
                className="row al mono"
                style={{ width: "175px", flexGrow: 0, gap: "6px", flexWrap: "wrap" }}
            >
                <span className="bill-id-text">{props.billId}</span>
                {props.purchaseType === "Credit" && (
                    <span
                        style={{
                            fontSize: "10.5px",
                            fontWeight: 700,
                            color: "#9a3412",
                            backgroundColor: "#ffedd5",
                            border: "1px solid #fdba74",
                            borderRadius: "4px",
                            padding: "0 5px",
                            fontFamily: "Poppins, sans-serif",
                        }}
                    >
                        Credit
                    </span>
                )}
            </div>
            <div className="row al" style={{ width: "160px", flexGrow: 0 }}>
                {props.supplierName}
            </div>
            <div
                className="row al"
                style={{
                    width: "200px",
                    flexGrow: 1,
                    flexShrink: 0,
                    overflow: "hidden",
                    paddingRight: "12px",
                }}
                title={description}
            >
                <span
                    style={{
                        display: "block",
                        width: "100%",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                    }}
                >
                    {description}
                </span>
            </div>
            <div className="row ar" style={{ width: "175px", flexGrow: 0 }}>
                {formatDraftLastModified(props.createdOn, props.billId)}
            </div>
            <div className="row ar" style={{ width: "175px", flexGrow: 0 }}>
                {formatDraftLastModified(
                    props.lastModified || props.createdOn,
                    props.billId,
                )}
            </div>
            <div className="row ar" style={{ width: "160px", flexGrow: 0 }}>
                {formatPrice(
                    props.billRows.reduce(
                        (sum, row) =>
                            sum +
                            roundToTwoDecimals(row.billedUPrice) *
                                floorToTwoDecimals(row.qty),
                        0,
                    ),
                )}
            </div>
            <div className="row ac" style={{ width: "150px", flexGrow: 0 }}>
                <EditButton
                    onClickFunction={() => props.onEditRow(props.billId)}
                />
                <DeleteButton
                    onClickFunction={() => props.onDeleteRow(props.billId)}
                />
            </div>
        </div>
    );
}

function DraftBills() {
    const navigate = useNavigate();
    const [draftBills, setDraftBills] =
        useState<BillToCreate[]>(getAllDraftBills());
    const [billToDelete, setBillToDelete] = useState<BillToCreate | undefined>(
        undefined,
    );

    const items = useItemStore((state) => state.items);

    const columns: Column[] = [
        { colName: "No.", width: "65px", flex: 0, alignment: "al" },
        { colName: "ID", width: "175px", flex: 0, alignment: "al" },
        { colName: "Supplier", width: "160px", flex: 0, alignment: "al" },
        { colName: "Items", width: "200px", flex: 1, alignment: "al" },
        { colName: "Created On", width: "175px", flex: 0, alignment: "ar" },
        { colName: "Last Modified", width: "175px", flex: 0, alignment: "ar" },
        { colName: "Total", width: "160px", flex: 0, alignment: "ar" },
        { colName: "Edit / Delete", width: "150px", flex: 0, alignment: "ac" },
    ];

    function saveCurrentBillToDraftIfModified() {
        const currentBill = useBillStore.getState().bill;
        const validRows = currentBill.billRows.filter((r) =>
            Boolean(r.item_id),
        );

        if (validRows.length === 0) return;

        const cleanedOngoing: BillToCreate = {
            ...currentBill,
            billRows: validRows.map((r) => ({
                ...r,
                qty: floorToTwoDecimals(r.qty),
                billedUPrice: roundToTwoDecimals(r.billedUPrice),
            })),
        };

        const existingDraft = draftBills.find(
            (dBill) => dBill.billId === cleanedOngoing.billId,
        );

        if (
            !existingDraft ||
            existingDraft.supplier_id !== cleanedOngoing.supplier_id ||
            !isEqual(existingDraft.billRows, cleanedOngoing.billRows)
        ) {
            addDraftBill(cleanedOngoing);
        }
    }

    function handleAddNewBill() {
        saveCurrentBillToDraftIfModified();
        useBillStore.setState({ bill: generateEmptyBill() });
        navigate("/");
    }

    function handleConfirmDeleteDraftBill(billId: string) {
        deleteDraftBill(billId);
        setDraftBills(getAllDraftBills());
        setBillToDelete(undefined);

        if (useBillStore.getState().bill.billId === billId) {
            useBillStore.setState({ bill: generateEmptyBill() });
        }
    }

    function handleLoadDraftBill(billId: string) {
        saveCurrentBillToDraftIfModified();

        const updatedDrafts = getAllDraftBills();
        const billToLoad = updatedDrafts.find((bill) => bill.billId === billId);
        if (billToLoad) {
            useBillStore.setState({
                bill: {
                    ...billToLoad,
                    billRows: billToLoad.billRows.map((row) => ({
                        ...row,
                        key: row.key || crypto.randomUUID(),
                    })),
                },
            });
        }
        navigate("/");
    }

    return (
        <>
            {billToDelete && (
                <DeleteDraftBillModal
                    draftBill={billToDelete}
                    onClose={() => setBillToDelete(undefined)}
                    onConfirmDelete={handleConfirmDeleteDraftBill}
                />
            )}

            <ButtonList>
                <button
                    type="button"
                    className="btn orng"
                    onClick={handleAddNewBill}
                >
                    + Add Bill
                </button>
                <div style={{ flexGrow: 1 }}></div>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {draftBills.map((bill, index) => (
                    <DraftBillRow
                        items={items}
                        key={bill.billId}
                        rowNo={index + 1}
                        billId={bill.billId}
                        purchaseType={bill.purchaseType}
                        billRows={bill.billRows}
                        supplierName={bill.supplierName}
                        createdOn={bill.createdOn}
                        lastModified={bill.lastModified}
                        onDeleteRow={(id) =>
                            setBillToDelete(
                                draftBills.find((b) => b.billId === id),
                            )
                        }
                        onEditRow={handleLoadDraftBill}
                    />
                ))}
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {draftBills.length} draft{" "}
                    {draftBills.length === 1 ? "bill" : "bills"} found
                </div>
            </div>
        </>
    );
}

export default DraftBills;
