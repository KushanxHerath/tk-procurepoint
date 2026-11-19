import { useState } from "react";
import "./EditSupplierModal.css";
import type { Supplier } from "../../types/types";
import { updateSingleSupplierById } from "../../services/supplierService";
import { useSupplierStore } from "../../stores/supplierStore";
import { formatPhoneInput, formatPhoneNumber } from "../../utility/formatting";

interface EditSupplierModalProps {
    supplier: Supplier;
    onClose: () => void;
}

export function isValidPhoneNo(phone: string): boolean {
    const cleanedPhone = phone.replace(/\s/g, "");
    return /^0\d{9}$/.test(cleanedPhone);
}

function EditSupplierModal({ supplier, onClose }: EditSupplierModalProps) {
    const [supplierData, setSupplierData] = useState<Supplier>({
        ...supplier,
        contactNo: formatPhoneInput(supplier.contactNo || ""),
    });
    const [errors, setErrors] = useState<string[]>([]);
    const [updating, setUpdating] = useState(false);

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

            setUpdating(true);
            await updateSingleSupplierById(supplier._id ?? "", {
                ...supplierData,
                name: supplierData.name.trim(),
                contactNo: supplierData.contactNo.replace(/\s/g, ""),
            });

            setUpdating(false);
            await useSupplierStore.getState().syncSuppliers();
            onClose();
        } catch (error) {
            setErrors([...errors, "Unknown error occurred"]);
            console.error(error);
            setUpdating(false);
        }
    }

    return (
        <div className="modal overlay edit">
            <div
                className="container-modal edit"
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-supplier-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="edit-supplier-title">Edit Supplier</h3>
                    <p>{supplier.name}</p>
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
                                <label htmlFor="edit-supplier-name">Name:</label>
                                <input
                                    id="edit-supplier-name"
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
                                <label htmlFor="edit-supplier-phone">
                                    Phone no:
                                </label>
                                <input
                                    id="edit-supplier-phone"
                                    className="mono"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={12}
                                    placeholder={`Current - ${formatPhoneNumber(supplier.contactNo)}`}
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
                                disabled={updating}
                            >
                                {updating ? "Updating..." : "Update"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default EditSupplierModal;
