import { useState } from "react";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./DraftBills.css";
import { getAllDraftBills } from "../../stores/draftBills";
import BillRow from "../POB/BillRow/BillRow";
import type { Item } from "../../types/types";
import { useItemStore } from "../../stores/itemStore";
import {
    decodeBillDate,
    formatPrice,
    getSinhalaName,
} from "../../utility/formatting";

interface DraftBillRowProps {
    billId: string;
    billRows: any[];
    supplierName: string;
    items: Item[];
}

function DraftBillRow(props: DraftBillRowProps) {
    function generateBillDescription(): string {
        const billRows = props.billRows;
        return billRows
            .map(
                (row) =>
                    `${getSinhalaName(props.items.find((item) => item._id === row.itemId)?.name ?? "")} ${row.qty}`,
            )
            .join(", ");
    }

    return (
        <div className="container-tr">
            <div className="row al" style={{ width: "150px", flexGrow: 0 }}>
                {props.billId}
            </div>
            <div className="row al" style={{ width: "150px", flexGrow: 0 }}>
                {props.supplierName}
            </div>
            <div
                className="row al"
                style={{
                    width: "200px",
                    flexGrow: 1,
                    flexShrink: 0,
                    overflow: "hidden",
                }}
            >
                {generateBillDescription()}
            </div>
            <div className="row ar" style={{ width: "200px", flexGrow: 0 }}>
                {decodeBillDate(props.billId)}
            </div>
            <div className="row ar" style={{ width: "200px", flexGrow: 0 }}>
                {formatPrice(
                    props.billRows.reduce(
                        (sum, row) => sum + row.billedUPrice * row.qty,
                        0,
                    ),
                )}
            </div>
        </div>
    );
}

function DraftBills() {
    const [draftBills, setDraftBills] = useState(getAllDraftBills());

    const items = useItemStore((state) => state.items);

    const columns: Column[] = [
        { colName: "ID", width: "150px", flex: 0, alignment: "al" },
        { colName: "Supplier", width: "150px", flex: 0, alignment: "al" },
        { colName: "Items", width: "200px", flex: 1, alignment: "al" },
        { colName: "Created At", width: "200px", flex: 0, alignment: "ar" },
        { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    ];

    return (
        <>
            <ButtonList>
                <button className="btn orng">+ Add Bill</button>
                <div style={{ flexGrow: 1 }}></div>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {draftBills.map((bill) => (
                    <DraftBillRow
                        items={items}
                        key={crypto.randomUUID()}
                        billId={bill.billId}
                        billRows={bill.billRows}
                        supplierName="Unknown"
                    />
                ))}
            </div>
        </>
    );
}

export default DraftBills;
