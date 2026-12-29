import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import { useSupplierStore } from "../../stores/supplierStore";
import { usePermissionStore } from "../../stores/permissionStore";
import SupplierRow from "./SupplierRow/SupplierRow";
import type { Supplier } from "../../types/types";
import { deleteSingleSupplierById } from "../../services/supplierService";
import { formatPhoneNumber } from "../../utility/formatting";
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
    const [searchQuery, setSearchQuery] = useState("");

    const suppliers = useSupplierStore((state) => state.suppliers);
    const syncSuppliers = useSupplierStore((state) => state.syncSuppliers);
    const canAdd = usePermissionStore((state) => state.can("addSupplier"));
    const canEdit = usePermissionStore((state) => state.can("editSupplier"));
    const canDelete = usePermissionStore((state) => state.can("deleteSupplier"));

    const columns: Column[] = [
        { colName: "No.", width: "65px", flex: 0, alignment: "al" },
        { colName: "Supplier name", width: "", flex: 1, alignment: "al" },
        { colName: "Contact no.", width: "160px", flex: 0, alignment: "ar" },
        { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
    ];

    const filteredSuppliers = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return suppliers;
        const queryNoSpaces = query.replace(/\s+/g, "");

        return suppliers.filter((s) => {
            const rawPhone = (s.contactNo || "").replace(/\s+/g, "");
            const formattedPhone = s.contactNo
                ? formatPhoneNumber(s.contactNo).toLowerCase()
                : "";
            return (
                s.name.toLowerCase().includes(query) ||
                (rawPhone !== "" && rawPhone.includes(queryNoSpaces)) ||
                (formattedPhone !== "" && formattedPhone.includes(query))
            );
        });
    }, [suppliers, searchQuery]);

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
                {canAdd ? (
                    <button
                        type="button"
                        className="btn orng"
                        onClick={() => setShowSupplierModal(true)}
                    >
                        + Add Supplier
                    </button>
                ) : (
                    <div />
                )}

                <div style={{ flexGrow: 1 }} />

                <div className="page-search-wrapper">
                    <span className="page-search-icon">
                        <Search size={16} />
                    </span>
                    <input
                        type="text"
                        className="page-search-input"
                        placeholder="Search suppliers by name or phone no..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="page-search-clear"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery("")}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div style={{ flexGrow: 1 }} />

                <RefreshButton
                    onClickHandler={async () => {
                        await syncSuppliers();
                    }}
                />
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                {filteredSuppliers.length === 0 ? (
                    <div className="table-empty-state">No result found</div>
                ) : (
                    filteredSuppliers.map((supplier, index) => (
                        <SupplierRow
                            key={supplier._id || index}
                            rowNo={index + 1}
                            supplier={supplier}
                            canEdit={canEdit}
                            canDelete={canDelete}
                            onEditBtnPressed={(supplier: Supplier) =>
                                setSupplierToEdit(supplier)
                            }
                            onDeleteBtnPressed={(supplier: Supplier) =>
                                setSupplierToDelete(supplier)
                            }
                        />
                    ))
                )}
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {filteredSuppliers.length}{" "}
                    {filteredSuppliers.length === 1 ? "supplier" : "suppliers"}{" "}
                    found
                </div>
            </div>
        </>
    );
}

export default Suppliers;
