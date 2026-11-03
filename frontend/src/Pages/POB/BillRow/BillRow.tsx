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
    onDataChange: (rowNo: number, data: {}) => void;
    onDeletePressed: (rowNo: number) => void;
}

function BillRow(props: BillRowProps) {
    const total = props.billedUPrice * props.qty;

    function selectItem(e: React.ChangeEvent<HTMLSelectElement>) {
        const id = e.target.value;
        const selected = props.items.find((item) => item._id === id);
        props.onDataChange(props.rowNo, {
            itemId: id,
            billedUPrice: selected?.unitPrice ?? 0,
            itemName: selected?.name ?? "",
        });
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
                    onChange={(e) =>
                        props.onDataChange(props.rowNo, {
                            qty: Number(e.target.value),
                        })
                    }
                />
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="no-step"
                    type="number"
                    value={props.billedUPrice}
                    style={{ width: "100px", textAlign: "center" }}
                    onChange={(e) =>
                        props.onDataChange(props.rowNo, {
                            billedUPrice: Number(e.target.value),
                        })
                    }
                />
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {total}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "100px" }}>
                <DeleteButton
                    onClickFunction={() => props.onDeletePressed(props.rowNo)}
                />
            </div>
        </div>
    );
}

export default BillRow;
