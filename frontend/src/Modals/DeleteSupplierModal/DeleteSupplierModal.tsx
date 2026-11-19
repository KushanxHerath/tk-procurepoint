import { useState } from "react";
import type { Supplier } from "../../types/types";

function DeleteSupplierModal(props: any) {
    const [isDeleting, setIsDeleting] = useState(false);

    const { supplier }: { supplier: Supplier } = props;

    async function onConfirm() {
        setIsDeleting(true);
        try {
            await props.handleDelete();
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="modal overlay" onClick={props.onClose}>
            <div
                className="container-modal delete"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-supplier-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="delete-supplier-title">
                        Are You Sure You Want to Delete This Supplier ?
                    </h3>
                    <p>{supplier.name}</p>
                </div>

                <div
                    className="div-formgroup actions"
                    style={{ padding: "20px 0px" }}
                >
                    <button
                        type="button"
                        className="btn"
                        disabled={isDeleting}
                        onClick={props.onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="btn danger"
                        disabled={isDeleting}
                        onClick={onConfirm}
                    >
                        {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeleteSupplierModal;
