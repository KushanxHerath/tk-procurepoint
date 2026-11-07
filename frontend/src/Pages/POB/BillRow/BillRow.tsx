import React, { useEffect } from "react";
import "./BillRow.css";
import type { Item } from "../../../types/types";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import { items } from "../../../../data";
import { formatPrice } from "../../../utility/formatting";

interface BillRowProps {
    rowNo: number;
    itemId: string;
    qty: number;
    billedUPrice: number;
    items: Item[];
    onChangeData: (rowNo: number, patch: {}) => void;
    onDeletePressed: (rowNo: number, itemName: string) => void;
}

const BillRow = React.memo(function BillRow(props: BillRowProps) {
    const { rowNo } = props;
    const total = props.billedUPrice * props.qty;
    const itemName =
        props.items.find((item) => item._id === props.itemId)?.name ?? "";

    const onSelectItem = (e: React.ChangeEvent<HTMLSelectElement>) => {
        props.onChangeData(rowNo, {
            itemId: e.target.value,
            itemName: props.items.find((item) => item._id === e.target.value)
                ?.name,
            billedUPrice: props.items.find(
                (item) => item._id === e.target.value,
            )?.unitPrice,
        });
    };

    return (
        <div className="container-tr">
            <div className="row al" style={{ flexGrow: 0, width: "50px" }}>
                {props.rowNo}
            </div>

            <div className="row al" style={{ flexGrow: 1 }}>
                <select value={props.itemId ?? ""} onChange={onSelectItem}>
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
                        props.onChangeData(rowNo, { qty: e.target.value })
                    }
                />
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="no-step"
                    type="number"
                    value={props.billedUPrice}
                    style={{ width: "100px", textAlign: "center" }}
                    disabled={props.itemId ? false : true}
                    onChange={(e) =>
                        props.onChangeData(rowNo, {
                            billedUPrice: e.target.value,
                        })
                    }
                />
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {formatPrice(total)}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "100px" }}>
                <DeleteButton
                    onClickFunction={() =>
                        props.onDeletePressed(rowNo, itemName)
                    }
                />
            </div>
        </div>
    );
});
export default BillRow;
