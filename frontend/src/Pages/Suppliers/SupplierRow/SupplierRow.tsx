import React from "react";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import EditButton from "../../../Components/EditButton/EditButton";
import { formatPhoneNumber } from "../../../utility/formatting";

// const columns: Column[] = [
//     { colName: "No", width: "50px", flex: 0, alignment: "al" },
//     { colName: "Supplier name", width: "", flex: 1, alignment: "al" },
//     { colName: "Contact no.", width: "200px", flex: 0, alignment: "al" },
//     { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
// ];

function SupplierRow(props: any) {
    const { supplier } = props;
    return (
        <div className="container-tr">
            <div className="row al" style={{ flexGrow: 0, width: "50px" }}>
                {props.rowNo}
            </div>

            <div className="row al" style={{ flexGrow: 1, width: "" }}>
                {supplier.name}
            </div>
            <div className="row ar" style={{ flexGrow: 0, width: "150px" }}>
                {formatPhoneNumber(supplier.contactNo)}
            </div>
            <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
                {supplier._id !== "6aed834a6ab8f052b5c65112" && (
                    <>
                        <EditButton
                            onClickFunction={() => {
                                props.onEditBtnPressed(supplier);
                            }}
                        />

                        <DeleteButton
                            onClickFunction={() =>
                                props.onDeleteBtnPressed(supplier)
                            }
                        />
                    </>
                )}
            </div>
        </div>
    );
}

export default SupplierRow;
