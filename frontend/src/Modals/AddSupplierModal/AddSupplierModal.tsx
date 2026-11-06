import { useState } from "react";
import "./AddSupplierModal.css";
import type { Supplier } from "../../types/types";
import { createSingleSupplier } from "../../services/supplierService";
import { useSupplierStore } from "../../stores/supplierStore";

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
            newErrors.push("Enter a valid phone number");
        }

        setErrors(newErrors);

        return newErrors.length === 0;
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        try {
            e.preventDefault();
            if (!validateForm()) {
                console.log("hi");
                return;
            }

            setAdding(true);
            const result = await createSingleSupplier(supplierData);

            setAdding(false);
            await useSupplierStore.getState().syncSuppliers();
            onClose();
        } catch (error) {
            console.log("ERROR OCCURED");
            setErrors([...errors, "Unknow error occured"]);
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
                aria-labelledby="edit-supplier-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="edit-supplier-title">Add Supplier</h3>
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
                                <label htmlFor="item-name">Name:</label>
                                <input
                                    id="item-name"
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
                                <label htmlFor="item-unit-price">
                                    Phone no:
                                </label>
                                <input
                                    id="item-unit-price"
                                    type="number"
                                    placeholder={`format: 070 XXX XXXX`}
                                    value={supplierData.contactNo}
                                    onChange={(e) =>
                                        setSupplierData({
                                            ...supplierData,
                                            contactNo: e.target.value.trim(),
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
