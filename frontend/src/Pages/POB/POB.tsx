import React, { useCallback, useState } from "react";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";
import BillRow from "./BillRow/BillRow";
import { useBillStore } from "../../stores/billStore";
import { useItemStore } from "../../stores/itemStore";

const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Delete", width: "100px", flex: 0, alignment: "ar" },
];

function POB() {
    const billRows = useBillStore((state) => state.billRows);
    const items = useItemStore((state) => state.items);
    return (
        <>
            <ButtonList>
                <button className="btn orng">+ Add Item</button>
                <div style={{ flexGrow: 1 }}></div>
                <button className="btn bo">Save as Draft</button>
                <button className="btn bo">Create New Bill</button>
                <button className="btn orng lft">Save & Print</button>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {billRows.map((billRow) => (
                    <BillRow
                        key={billRow.key}
                        rowNo={billRow.rowNo}
                        itemId={billRow.itemId}
                        itemName={billRow.itemName}
                        qty={billRow.qty}
                        billedUPrice={billRow.billedUPrice}
                        items={items}
                    />
                ))}

                <div className="div-add-btn">
                    <button className="btn orng">+ Add Item</button>
                </div>
                <div className="div-total orng">GRAND TOTAL :</div>
            </div>
        </>
    );
}

export default POB;
