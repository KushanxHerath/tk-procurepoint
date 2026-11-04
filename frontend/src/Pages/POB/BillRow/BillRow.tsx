import React from "react";
import "./BillRow.css";
import type { Item } from "../../../types/types";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";

interface BillRowProps {
    rowNo: number;
    itemId: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
    items: Item[];
}

function BillRow(props: BillRowProps) {
    const total = props.billedUPrice * props.qty;

    function selectItem(e: React.ChangeEvent<HTMLSelectElement>) {
        const id = e.target.value;
        const selected = props.items.find((item) => item._id === id);
    }

    return (
        <div className="container-tr">
            <div className="row al" style={{ flexGrow: 0, width: "50px" }}>
                {props.rowNo}
            </div>

            <div className="row al" style={{ flexGrow: 1 }}>
                <select value={props.itemId ?? ""} onChange={selectItem}>
                    <option value="" disabled hidden>
                        --Select Item--
                    </option>
                    {props.items.map((item) => (
                        <option key={item._id} value={item._id}>
                            {item.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="no-step"
                    type="number"
                    step={0.01}
                    value={props.qty}
                    style={{ width: "100px", textAlign: "center" }}
                    onChange={(e) => console.log("Quantity Changed")}
                />
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="no-step"
                    type="number"
                    value={props.billedUPrice}
                    style={{ width: "100px", textAlign: "center" }}
                    onChange={(e) => console.log("Billed U Price Changed")}
                />
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {total}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "100px" }}>
                <DeleteButton
                    onClickFunction={() => console.log(props.rowNo)}
                />
            </div>
        </div>
    );
}

export default BillRow;
