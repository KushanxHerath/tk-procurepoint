import React, { useState } from "react";
import { deleteSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";

function DeleteItemModal({ item, onClose }: any) {
    const [isDeleteing, setIsDeleting] = useState(false);
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

    async function handleSubmit(e: React.MouseEvent<HTMLButtonElement>) {
        try {
            setIsDeleting(true);
            const deletedItem = (await deleteSingleItemById(item._id)).data;
            if (!deletedItem) {
                throw new Error("Item could not be deleted !");
            }
            await loadItemsToStore(true);
            console.log("Item Deleted Successfully !");
            console.log(deletedItem);
            setIsDeleting(false);
            onClose();
        } catch (err) {
            console.log(err);
            setIsDeleting(false);
        }
    }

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
                    <p>{item.name}</p>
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
                        className="btn orng"
                        disabled={isDeleteing}
                        onClick={handleSubmit}
                    >
                        {isDeleteing ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DeleteItemModal;
