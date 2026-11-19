import { useState } from "react";
import "./AddSupplierModal.css";
import type { Supplier } from "../../types/types";
import { createSingleSupplier } from "../../services/supplierService";
import { useSupplierStore } from "../../stores/supplierStore";
import { formatPhoneInput } from "../../utility/formatting";

interface AddSupplierModalProps {
    onClose: () => void;
}
type CreateSupplierData = Pick<Supplier, "name" | "contactNo">;

export function isValidPhoneNo(phone: string): boolean {
    const cleanedPhone = phone.replace(/\s/g, "");
    return /^0\d{9}$/.test(cleanedPhone);
}

function AddSupplierModal({ onClose }: AddSupplierModalProps) {
    const [supplierData, setSupplierData] = useState<CreateSupplierData>({
        name: "",
        contactNo: "",
    });

    const [errors, setErrors] = useState<string[]>([]);
    const [adding, setAdding] = useState(false);

    function validateForm(): boolean {
        const newErrors: string[] = [];

        if (!supplierData.name.trim()) {
            newErrors.push("Name is required.");
        }

        if (!isValidPhoneNo(supplierData.contactNo)) {
            newErrors.push("Enter a valid 10-digit phone number.");
        }

        setErrors(newErrors);

        return newErrors.length === 0;
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        try {
            e.preventDefault();
            if (!validateForm()) {
                return;
            }

            setAdding(true);
            await createSingleSupplier({
                name: supplierData.name.trim(),
                contactNo: supplierData.contactNo.replace(/\s/g, ""),
            });

            setAdding(false);
            await useSupplierStore.getState().syncSuppliers();
            onClose();
        } catch (error) {
            setErrors([...errors, "Unknown error occurred"]);
            console.error(error);
            setAdding(false);
        }
    }

    return (
        <div className="modal overlay edit">
            <div
                className="container-modal edit"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-supplier-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="add-supplier-title">Add Supplier</h3>
                </div>

                <div className="div-form modal">
                    <form
                        className="form-edit-item"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        {/* FORM INPUTS SECTION */}
                        <div className="div-formgroup inputs">
                            <div className="div-input">
                                <label htmlFor="supplier-name">Name:</label>
                                <input
                                    id="supplier-name"
                                    type="text"
                                    value={supplierData.name}
                                    onChange={(e) =>
                                        setSupplierData({
                                            ...supplierData,
                                            name: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="div-input">
                                <label htmlFor="supplier-contact-no">
                                    Phone no:
                                </label>
                                <input
                                    id="supplier-contact-no"
                                    className="mono"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={12}
                                    placeholder="070 XXX XXXX"
                                    value={supplierData.contactNo}
                                    onChange={(e) =>
                                        setSupplierData({
                                            ...supplierData,
                                            contactNo: formatPhoneInput(
                                                e.target.value,
                                            ),
                                        })
                                    }
                                />
                            </div>
                        </div>

                        {/* FORM ERROR SECTION */}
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

                        {/* FORM ACTIONS SECTION */}
                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                onClick={onClose}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn orng"
                                disabled={adding}
                            >
                                {adding ? "Adding..." : "Add"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default AddSupplierModal;
