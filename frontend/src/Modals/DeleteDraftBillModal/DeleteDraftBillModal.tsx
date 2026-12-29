import type { BillToCreate } from "../../types/billTypes";

interface DeleteDraftBillModalProps {
    draftBill: BillToCreate;
    onClose: () => void;
    onConfirmDelete: (billId: string) => void;
}

function DeleteDraftBillModal({
    draftBill,
    onClose,
    onConfirmDelete,
}: DeleteDraftBillModalProps) {
    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal delete"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-draft-bill-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className="div-header"
                    style={{ padding: "24px 20px", gap: "6px" }}
                >
                    <h3 id="delete-draft-bill-title">
                        Are You Sure You Want to Delete This Draft Bill?
                    </h3>
                    <p
                        className="mono bill-id-text"
                        style={{
                            fontWeight: 300,
                            color: "#fd6100",
                            marginTop: "4px",
                        }}
                    >
                        {draftBill.billId}
                    </p>
                    <p style={{ fontSize: "14px", color: "#574c45" }}>
                        Supplier: {draftBill.supplierName || "Unknown"}
                    </p>
                </div>

                <div
                    className="div-formgroup actions"
                    style={{ padding: "20px 0px" }}
                >
                    <button type="button" className="btn" onClick={onClose}>
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="btn danger"
                        onClick={() => onConfirmDelete(draftBill.billId)}
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeleteDraftBillModal;
