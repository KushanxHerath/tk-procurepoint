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
import BillRow from "../POB/BillRow/BillRow";
import type { Item } from "../../types/types";
import { useItemStore } from "../../stores/itemStore";
import {
    decodeBillDate,
    formatPrice,
    getSinhalaName,
} from "../../utility/formatting";
import type { BillRowToCreate, BillToCreate } from "../../types/billTypes";
import DeleteButton from "../../Components/DeleteButton/DeleteButton";
import EditButton from "../../Components/EditButton/EditButton";
import { generateEmptyBill, useBillStore } from "../../stores/billStore";
import { useNavigate } from "react-router-dom";
import { isEqual } from "lodash";

interface DraftBillRowProps {
    billId: string;
    billRows: BillRowToCreate[];
    supplierName: string;
    items: Item[];
    onEditRow: (billId: string) => void;
    onDeleteRow: (billId: string) => void;
}

function DraftBillRow(props: DraftBillRowProps) {
    function generateBillDescription(): string {
        const billRows = props.billRows;
        return billRows
            .map(
                (row) =>
                    `${getSinhalaName(props.items.find((item) => item._id === row.item_id)?.name ?? "")} ${row.qty}`,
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
            <div className="row ac" style={{ width: "200px", flexGrow: 0 }}>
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

    const items = useItemStore((state) => state.items);

    const columns: Column[] = [
        { colName: "ID", width: "150px", flex: 0, alignment: "al" },
        { colName: "Supplier", width: "150px", flex: 0, alignment: "al" },
        { colName: "Items", width: "200px", flex: 1, alignment: "al" },
        { colName: "Created At", width: "200px", flex: 0, alignment: "ar" },
        { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
        { colName: "Edit / Delete", width: "200px", flex: 0, alignment: "ac" },
    ];

    function handleDeleteDraftBill(billId: string) {
        deleteDraftBill(billId);
        setDraftBills(getAllDraftBills());
    }

    function handleLoadDraftBill(billId: string) {
        // checking if current bill is in the draft bill list and if not
        // saving it before selecting the draft bill
        useBillStore.getState().removeEmptyRows();
        const onGoingBill = useBillStore.getState().bill;
        const isInDraft = draftBills.find(
            (dBill) => dBill.billId === onGoingBill.billId,
        );
        if (
            onGoingBill.billRows.length !== 0 &&
            (!isInDraft || !isEqual(isInDraft, onGoingBill ?? {}))
        ) {
            addDraftBill(onGoingBill);
            console.log("SAVING THE CURRENT INVOICE BEFORE PROCCEEDING...");
        }

        //load draft bill to editing
        const billToLoad = draftBills.find((bill) => bill.billId === billId);
        useBillStore.setState({ bill: billToLoad });
        navigate("/");
    }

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
                        supplierName={bill.supplierName}
                        onDeleteRow={handleDeleteDraftBill}
                        onEditRow={handleLoadDraftBill}
                    />
                ))}
            </div>
        </>
    );
}

export default DraftBills;
