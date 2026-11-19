import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import EditButton from "../../../Components/EditButton/EditButton";
import {
    formatPhoneNumber,
    formatRowNumber,
} from "../../../utility/formatting";

function SupplierRow(props: any) {
    const { supplier } = props;
    return (
        <div className="container-tr">
            <div
                className="row al mono"
                style={{ flexGrow: 0, width: "65px" }}
            >
                {formatRowNumber(props.rowNo)}
            </div>

            <div className="row al" style={{ flexGrow: 1, width: "" }}>
                {supplier.name}
            </div>
            <div
                className="row ar mono"
                style={{ flexGrow: 0, width: "160px" }}
            >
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
