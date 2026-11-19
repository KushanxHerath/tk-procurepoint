function DeleteBillingRowModal({ rowNo, itemName, onClose, onDelete }: any) {
    return (
        <div className="modal overlay">
            <div
                className="container-modal delete"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-item-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="delete-item-title">
                        Are You Sure You Want to Delete This Item ?
                    </h3>
                    <p>{itemName}</p>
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
                        onClick={() => {
                            onDelete(rowNo);
                        }}
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeleteBillingRowModal;
