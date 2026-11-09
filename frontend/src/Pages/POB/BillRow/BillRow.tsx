import React, { useEffect } from "react";
import "./BillRow.css";
import type { Item } from "../../../types/types";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import { items } from "../../../../data";
import { formatPrice } from "../../../utility/formatting";
import { useBillStore } from "../../../stores/billStore";

interface BillRowProps {
    rowNo: number;
    item_id: string;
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
        props.items.find((item) => item._id === props.item_id)?.name ?? "";

    function onSelectItem(e: React.ChangeEvent<HTMLSelectElement>) {
        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? {
                              ...billRow,
                              billedUPrice:
                                  props.items.find(
                                      (item) => item._id === e.target.value,
                                  )?.unitPrice ?? 0.0,
                              item_id: e.target.value,
                              itemName:
                                  props.items.find(
                                      (item) => item._id === e.target.value,
                                  )?.name ?? "",
                          }
                        : billRow,
                ),
            },
        }));
    }
    function changeUnitPrice(e: React.ChangeEvent<HTMLInputElement>) {
        const value = Number(e.target.value);

        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1
                        ? { ...billRow, billedUPrice: value }
                        : billRow,
                ),
            },
        }));
    }
    function changeQty(e: React.ChangeEvent<HTMLInputElement>, rowNo: number) {
        const value = Number(e.target.value);

        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.map((billRow, index) =>
                    index === rowNo - 1 ? { ...billRow, qty: value } : billRow,
                ),
            },
        }));
    }
    function deleteRow() {
        useBillStore.setState((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.filter(
                    (billRow, index) => index !== rowNo - 1,
                ),
            },
        }));
    }

    return (
        <div className="container-tr">
            <div className="row al" style={{ flexGrow: 0, width: "50px" }}>
                {props.rowNo}
            </div>

            <div className="row al" style={{ flexGrow: 1 }}>
                <select value={props.item_id ?? ""} onChange={onSelectItem}>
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
                    data-row={rowNo}
                    onChange={(e) => changeQty(e, rowNo)}
                />
            </div>

            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                <input
                    className="no-step"
                    type="number"
                    value={props.billedUPrice}
                    style={{ width: "100px", textAlign: "center" }}
                    disabled={props.item_id ? false : true}
                    onChange={changeUnitPrice}
                />
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
                {formatPrice(total)}
            </div>

            <div className="row ar" style={{ flexGrow: 0, width: "100px" }}>
                <DeleteButton onClickFunction={deleteRow} />
            </div>
        </div>
    );
});
export default BillRow;
