import { useState } from "react";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import { useSupplierStore } from "../../stores/supplierStore";
import SupplierRow from "./SupplierRow/SupplierRow";
import type { Supplier } from "../../types/types";
import { deleteSingleSupplierById } from "../../services/supplierService";
import DeleteSupplierModal from "../../Modals/DeleteSupplierModal/DeleteSupplierModal";
import EditSupplierModal from "../../Modals/EditSupplierModal/EditSupplierModal";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import AddSupplierModal from "../../Modals/AddSupplierModal/AddSupplierModal";

function Suppliers() {
    const [supplierToDelete, setSupplierToDelete] = useState<
        Supplier | undefined
    >(undefined);
    const [supplierToEdit, setSupplierToEdit] = useState<Supplier | undefined>(
        undefined,
    );
    const [showAddSupplierModal, setShowSupplierModal] = useState(false);

    const suppliers = useSupplierStore((state) => state.suppliers);
    const syncSuppliers = useSupplierStore((state) => state.syncSuppliers);

    const columns: Column[] = [
        { colName: "No.", width: "65px", flex: 0, alignment: "al" },
        { colName: "Supplier name", width: "", flex: 1, alignment: "al" },
        { colName: "Contact no.", width: "160px", flex: 0, alignment: "ar" },
        { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
    ];

    async function handleDelete() {
        try {
            await deleteSingleSupplierById(supplierToDelete?._id ?? "");
            await syncSuppliers();
        } catch (error) {
            console.error(error);
        } finally {
            setSupplierToDelete(undefined);
        }
    }

    return (
        <>
            {supplierToDelete && (
                <DeleteSupplierModal
                    supplier={supplierToDelete}
                    handleDelete={handleDelete}
                    onClose={() => {
                        setSupplierToDelete(undefined);
                    }}
                />
            )}
            {supplierToEdit && (
                <EditSupplierModal
                    supplier={supplierToEdit}
                    onClose={() => setSupplierToEdit(undefined)}
                />
            )}
            {showAddSupplierModal && (
                <AddSupplierModal onClose={() => setShowSupplierModal(false)} />
            )}
            <ButtonList>
                <button
                    type="button"
                    className="btn orng"
                    onClick={() => setShowSupplierModal(true)}
                >
                    + Add Supplier
                </button>
                <div style={{ flexGrow: 1 }}></div>
                <RefreshButton
                    onClickHandler={async () => {
                        await syncSuppliers();
                    }}
                />
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {suppliers.map((supplier, index) => (
                    <SupplierRow
                        key={supplier._id || index}
                        rowNo={index + 1}
                        supplier={supplier}
                        onEditBtnPressed={(supplier: Supplier) =>
                            setSupplierToEdit(supplier)
                        }
                        onDeleteBtnPressed={(supplier: Supplier) =>
                            setSupplierToDelete(supplier)
                        }
                    />
                ))}
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {suppliers.length}{" "}
                    {suppliers.length === 1 ? "supplier" : "suppliers"} found
                </div>
            </div>
        </>
    );
}

export default Suppliers;
