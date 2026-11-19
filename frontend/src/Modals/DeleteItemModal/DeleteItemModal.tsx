import React, { useState } from "react";
import axios from "axios";
import { AlertTriangle } from "lucide-react";
import { deleteSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";
import { useAuthStore } from "../../stores/authStore";
import type { Item } from "../../types/types";
import "./DeleteItemModal.css";

interface DeleteItemModalProps {
    item: Item;
    onClose: () => void;
}

function DeleteItemModal({ item, onClose }: DeleteItemModalProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [authUsername, setAuthUsername] = useState("");
    const [authPassword, setAuthPassword] = useState("");
    const [errors, setErrors] = useState<string[]>([]);

    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
    const currentUserRole =
        useAuthStore((state) => state.user?.role) ?? "Cashier";
    const isOwner = currentUserRole === "Owner";

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const newErrors: string[] = [];
        if (!isOwner && !authUsername.trim()) {
            newErrors.push("Owner username is required.");
        }
        if (!authPassword) {
            newErrors.push("Owner password is required.");
        }

        if (newErrors.length > 0) {
            setErrors(newErrors);
            return;
        }

        try {
            if (!item._id) {
                throw new Error("Item ID is missing.");
            }
            setIsDeleting(true);
            setErrors([]);

            const result = await deleteSingleItemById(item._id, {
                ...(isOwner ? {} : { authUsername: authUsername.trim() }),
                authPassword,
            });

            if (!result?.data) {
                throw new Error("Item could not be deleted!");
            }

            await loadItemsToStore(true);
            setIsDeleting(false);
            onClose();
        } catch (err: unknown) {
            let message = "Failed to delete item.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            setErrors([message]);
            setIsDeleting(false);
        }
    }

    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal delete delete-item-danger"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-item-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="delete-item-title">Delete Item</h3>
                    <p>{item.name}</p>
                </div>

                <div className="delete-item-body">
                    <div className="delete-item-warning-box" role="note">
                        <AlertTriangle
                            size={22}
                            className="delete-item-warning-icon"
                        />
                        <p className="delete-item-warning-text">
                            Deleting this item would affect Analytics and
                            Statistics. Are you sure you want to delete this
                            item?
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="delete-item-cred-section">
                            <span className="delete-item-cred-title">
                                {isOwner
                                    ? "Confirm with your Owner password to proceed"
                                    : "Owner authorization is required to delete an item"}
                            </span>

                            {!isOwner && (
                                <div className="div-input">
                                    <label htmlFor="delete-owner-username">
                                        Owner Username:
                                    </label>
                                    <input
                                        id="delete-owner-username"
                                        type="text"
                                        autoComplete="off"
                                        placeholder="Enter Owner username"
                                        value={authUsername}
                                        disabled={isDeleting}
                                        onChange={(e) =>
                                            setAuthUsername(e.target.value)
                                        }
                                    />
                                </div>
                            )}

                            <div
                                className="div-input"
                                style={{ marginBottom: 0 }}
                            >
                                <label htmlFor="delete-owner-password">
                                    Owner Password:
                                </label>
                                <input
                                    id="delete-owner-password"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="Enter Owner password"
                                    value={authPassword}
                                    disabled={isDeleting}
                                    onChange={(e) =>
                                        setAuthPassword(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {errors.map((err) => (
                                <p key={err} role="alert">
                                    &#8226; {err}
                                </p>
                            ))}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                disabled={isDeleting}
                                onClick={onClose}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn danger"
                                disabled={isDeleting}
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default DeleteItemModal;
