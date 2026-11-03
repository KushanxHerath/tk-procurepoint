import React, { useCallback, useState } from "react";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";
import type { Item } from "../../types/types";
import { useItemStore } from "../../stores/itemStore";
import BillRow from "./BillRow/BillRow";
import DeleteBillingRowModal from "../../Modals/DeleteBillingRowModal/DeleteBillingRowModal";
import { formatPrice } from "../../utility/formatting";

interface BillRow {
    rowNo: number;
    itemId: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
    items?: Item[];
}

const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Delete", width: "100px", flex: 0, alignment: "ar" },
];

const POBTableRow = React.memo(BillRow);

function POB() {
    const [billRows, setBillRows] = useState<BillRow[]>([
        { rowNo: 1, itemId: "", itemName: "", qty: 1, billedUPrice: 0 },
    ]);

    const [showDeleteRowModal, setShowDeleteRowModal] = useState<null | number>(
        null,
    );

    const items = useItemStore((state) => state.items);

    const total = billRows.reduce(
        (sum, row) => sum + row.qty * row.billedUPrice,
        0,
    );

    // ✅ stable reference — React.memo වැඩ කරන්න
    const changeBillRowData = useCallback(
        (rowNo: number, patch: Partial<BillRow>) => {
            setBillRows((prev) =>
                prev.map((row) =>
                    row.rowNo === rowNo ? { ...row, ...patch } : row,
                ),
            );
        },
        [],
    );

    function addRow() {
        setBillRows((prev) => {
            const nextRowNo = prev.length
                ? Math.max(...prev.map((r) => r.rowNo)) + 1
                : 1;
            return [
                ...prev,
                {
                    rowNo: nextRowNo,
                    itemId: "",
                    itemName: "",
                    qty: 1,
                    billedUPrice: 0,
                },
            ];
        });
    }
    const deleteRow = useCallback((rowNo: number) => {
        setBillRows((prev) => {
            const filtered = prev.filter((row) => row.rowNo !== rowNo);

            return filtered.map((row, index) => ({
                ...row,
                rowNo: index + 1,
            }));
        });

        setShowDeleteRowModal(null);
    }, []);

    return (
        <>
            {showDeleteRowModal && (
                <DeleteBillingRowModal
                    rowNo={showDeleteRowModal}
                    itemName={
                        billRows.find((row) => row.rowNo == showDeleteRowModal)
                            ?.itemName
                    }
                    onClose={() => setShowDeleteRowModal(null)}
                    onDelete={deleteRow}
                />
            )}
            <ButtonList>
                <button className="btn orng" onClick={addRow}>
                    + Add Item
                </button>
                <div style={{ flexGrow: 1 }}></div>
                <button className="btn bo">Save as Draft</button>
                <button className="btn bo">Create New Bill</button>
                <button className="btn orng lft">Save & Print</button>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />

                {billRows.map((rowData) => (
                    <POBTableRow
                        key={rowData.rowNo}
                        rowNo={rowData.rowNo}
                        itemId={rowData.itemId}
                        itemName={rowData.itemName}
                        qty={rowData.qty}
                        billedUPrice={rowData.billedUPrice}
                        items={items}
                        onDataChange={changeBillRowData}
                        onDeletePressed={(rowNo: number) => {
                            setShowDeleteRowModal(rowNo);
                        }}
                    />
                ))}

                <div className="div-add-btn">
                    <button className="btn orng" onClick={addRow}>
                        + Add Item
                    </button>
                </div>
                <div className="div-total orng">
                    GRAND TOTAL : {formatPrice(total)}
                </div>
            </div>
        </>
    );
}

export default POB;
