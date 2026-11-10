import React, { useCallback, useState } from "react";
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";
import BillRow from "./BillRow/BillRow";
import { generateEmptyBill, useBillStore } from "../../stores/billStore";
import { useItemStore } from "../../stores/itemStore";
import DeleteBillingRowModal from "../../Modals/DeleteBillingRowModal/DeleteBillingRowModal";
import { formatPrice } from "../../utility/formatting";
import { useSupplierStore } from "../../stores/supplierStore";
import { addDraftBill, deleteDraftBill } from "../../stores/draftBills";
import { createSingleBill } from "../../services/billService";
import type { BillToCreate } from "../../types/billTypes";
import isEqual from "lodash/isEqual";
import WannaUpdateDraftBillModal from "../../Modals/WannUpdateDraftBillModal/WannaUpdateDraftBillModal";

const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    { colName: "Delete", width: "100px", flex: 0, alignment: "ar" },
];

function POB() {
    const bill = useBillStore((state) => state.bill);
    const suppliers = useSupplierStore((state) => state.suppliers);
    const items = useItemStore((state) => state.items);

    const { billRows } = bill;

    const [deleteModal, setDeleteModal] = useState<any>(undefined);
    const [showUpdateModal, setShowUpdateModal] = useState(false);
    const [isDraft, setIsDraft] = useState<boolean>(() => {
        const drafts: BillToCreate[] = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        );

        return drafts.some((localBill) => localBill.billId === bill.billId);
    });

    function createNewBill() {
        const localBill: BillToCreate = JSON.parse(
            localStorage.getItem("localDraftBills") ?? "[]",
        ).find((localBill: BillToCreate) => localBill.billId === bill.billId);

        if (!isEqual(localBill, useBillStore.getState().bill)) {
            setShowUpdateModal(true);
            return;
        }

        setIsDraft(false);
        useBillStore.setState({ bill: generateEmptyBill() });
    }

    async function handleSave() {
        try {
            useBillStore.getState().removeEmptyRows();
            const result = await createSingleBill(useBillStore.getState().bill);
            if (result) {
                deleteDraftBill(useBillStore.getState().bill.billId);
                useBillStore.setState({ bill: generateEmptyBill() });
            }
        } catch (error) {
            console.log(error);
        }
    }

    return (
        <>
            {deleteModal && (
                <DeleteBillingRowModal
                    rowNo={deleteModal.no}
                    itemName={deleteModal.itemName}
                    onClose={() => setDeleteModal(undefined)}
                    onDelete={() => {
                        console.log("Showing delete bill row modal.");
                    }}
                />
            )}
            {showUpdateModal && (
                <WannaUpdateDraftBillModal
                    onNo={() => {
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        useBillStore.setState({ bill: generateEmptyBill() });
                    }}
                    onYes={() => {
                        addDraftBill(useBillStore.getState().bill);
                        setShowUpdateModal(false);
                        setIsDraft(false);
                        useBillStore.setState({ bill: generateEmptyBill() });
                    }}
                />
            )}
            <ButtonList>
                <div
                    style={{
                        fontWeight: "500",
                        fontSize: "18px",
                    }}
                >
                    <span style={{ fontSize: "24px", fontWeight: "600" }}>
                        Invoice ID:
                    </span>{" "}
                    {bill.billId}
                    <div
                        style={{ width: "20px", display: "inline-block" }}
                    ></div>
                    <span style={{ fontSize: "24px", fontWeight: "600" }}>
                        Supplier:
                    </span>
                    <select
                        value={bill.supplier_id}
                        style={{
                            marginLeft: "5px",
                            padding: "3px",
                            paddingBottom: "3px",
                            marginTop: "-10px",
                        }}
                        onChange={(e) => {
                            useBillStore.setState((state) => ({
                                bill: {
                                    ...state.bill,
                                    supplier_id: e.target.value,
                                    supplierName:
                                        e.target.selectedOptions[0].dataset
                                            .name ?? "",
                                },
                            }));
                        }}
                    >
                        <option value={"6aed834a6ab8f052b5c65112"} hidden>
                            Unknown
                        </option>
                        {suppliers.map((supplier) => (
                            <option
                                key={supplier._id}
                                value={supplier._id}
                                data-name={supplier.name}
                            >
                                {supplier.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div style={{ flexGrow: 1 }}></div>
                <button
                    className="btn bo"
                    onClick={(e) => {
                        addDraftBill({ ...bill });
                        setIsDraft(true);
                    }}
                >
                    {isDraft ? "Update Draft" : "Save as Draft"}
                </button>
                <button className="btn bo" onClick={createNewBill}>
                    Create New Bill
                </button>
                <button className="btn orng lft" onClick={handleSave}>
                    Save & Print
                </button>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {billRows.map((billRow, index) => (
                    <BillRow
                        key={billRow.key}
                        rowNo={index + 1}
                        item_id={billRow.item_id}
                        qty={billRow.qty}
                        billedUPrice={billRow.billedUPrice}
                        items={items}
                        onChangeData={() => console.log("Item changed")}
                        onDeletePressed={() => console.log("Delete pressed")}
                    />
                ))}

                <div className="div-add-btn">
                    <button
                        className="btn orng"
                        onClick={() => {
                            useBillStore.getState().addBillRow();
                        }}
                    >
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
