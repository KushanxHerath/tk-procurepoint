import React, { useCallback, useState } from "react";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";
import BillRow from "./BillRow/BillRow";
import { useBillStore } from "../../stores/billStore";
import { useItemStore } from "../../stores/itemStore";
import DeleteBillingRowModal from "../../Modals/DeleteBillingRowModal/DeleteBillingRowModal";
import { formatPrice } from "../../utility/formatting";
import { generateInvoiceId } from "../../utility/randomgen";
import { addDraftBill } from "../../stores/draftBills";

const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Delete", width: "100px", flex: 0, alignment: "ar" },
];

function POB() {
    const [deleteModal, setDeleteModal] = useState<any>(undefined);

    const billRows = useBillStore((state) => state.billRows);
    const billId = useBillStore((state) => state.billId);
    const isDraft = useBillStore((state) => state.isDraft);
    const patchBillData = useBillStore((state) => state.patchBillData);
    const changeBillId = useBillStore((state) => state.changeBillId);
    const changeIsDraft = useBillStore((state) => state.changeIsDraft);
    const addBillRow = useBillStore((state) => state.addBillRow);
    const deleteBillRow = useBillStore((state) => state.deleteBillRow);
    const resetToNewBill = useBillStore((state) => state.resetToNewBill);
    const items = useItemStore((state) => state.items);

    const changeData = useCallback(
        (rowNo: number, patch: {}) => {
            console.log("Changing data on row : ", rowNo, patch);
            patchBillData(rowNo, patch);
        },
        [patchBillData],
    );

    const deleteRow = useCallback(
        (rowNo: number) => {
            deleteBillRow(rowNo);
            setDeleteModal(undefined);
        },
        [deleteBillRow],
    );

    const onDeletePressed = useCallback((rowNo: number, itemName: string) => {
        setDeleteModal({ no: rowNo, itemName });
    }, []);

    function addBillToDraft() {
        const bill = {
            billId,
            billRows,
            isDraft: true,
        };

        changeIsDraft(true);
        addDraftBill(bill);
    }

    return (
        <>
            {deleteModal && (
                <DeleteBillingRowModal
                    rowNo={deleteModal.no}
                    itemName={deleteModal.itemName}
                    onClose={() => setDeleteModal(undefined)}
                    onDelete={deleteRow}
                />
            )}
            <ButtonList>
                <div
                    style={{
                        alignContent: "center",
                        fontWeight: "500",
                        fontSize: "18px",
                    }}
                >
                    <span style={{ fontSize: "24px", fontWeight: "600" }}>
                        Invoice ID:
                    </span>{" "}
                    {billId ?? ""}
                </div>
                <div style={{ flexGrow: 1 }}></div>
                <button className="btn bo" onClick={addBillToDraft}>
                    {isDraft ? "Update Draft Bill" : "Save as Draft"}
                </button>
                <button className="btn bo" onClick={resetToNewBill}>
                    Create New Bill
                </button>
                <button className="btn orng lft">Save & Print</button>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {billRows.map((billRow) => (
                    <BillRow
                        key={billRow.key}
                        rowNo={billRow.rowNo}
                        itemId={billRow.itemId}
                        // itemName={billRow.itemName}
                        qty={billRow.qty}
                        billedUPrice={billRow.billedUPrice}
                        items={items}
                        onChangeData={changeData}
                        onDeletePressed={onDeletePressed}
                    />
                ))}

                <div className="div-add-btn">
                    <button className="btn orng" onClick={addBillRow}>
                        + Add Item
                    </button>
                </div>
                <div className="div-total orng">
                    GRAND TOTAL :{" "}
                    {formatPrice(
                        billRows.reduce((sum, row) => {
                            return sum + row.billedUPrice * row.qty;
                        }, 0),
                    )}
                </div>
            </div>
        </>
    );
}

export default POB;
