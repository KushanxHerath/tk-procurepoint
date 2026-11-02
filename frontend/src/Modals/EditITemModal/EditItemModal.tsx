import { useState } from "react";
import "./EditItemModal.css";
import type { Item, SingleItemSuccessResponse } from "../../types/types";
import { formatPrice } from "../../utility/formatting";
import { updateSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";

interface EditItemModalProps {
  initialItem: Item;
  onClose: () => void;
}

function EditItemModal({ initialItem, onClose }: EditItemModalProps) {
  const [item, setItem] = useState<Item>({ ...initialItem });
  const [errors, setErrors] = useState<string[]>([]);
  const [updating, setUpdating] = useState(false);

  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

  function validateForm(): boolean {
    const newErrors: string[] = [];

    if (!item.name.trim()) {
      newErrors.push("Name is required.");
    }

    if (!Number.isFinite(item.unitPrice) || item.unitPrice <= 0) {
      newErrors.push("Enter a valid Unit Price.");
    }

    setErrors(newErrors);

    return newErrors.length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      if (!initialItem._id) {
        throw new Error("Item ID is missing.");
      }

      setUpdating(true);

      const response = await updateSingleItemById(initialItem._id, {
        name: item.name,
        unitPrice: Math.round((item.unitPrice + Number.EPSILON) * 100) / 100,
      });

      await loadItemsToStore(true);
      console.log(response.data);
      setUpdating(false);
      onClose();
    } catch (err) {
      console.error(err);
      setUpdating(false);
    }
  }

  return (
    <div className="overlay-edit-modal">
      <div
        className="container-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-item-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="div-header-edit-modal">
          <h3 id="edit-item-title">Edit Item</h3>
          <p>{initialItem.name}</p>
        </div>

        <div className="div-form-edit-modal">
          <form className="form-edit-item" onSubmit={handleSubmit} noValidate>
            {/* FORM INPUTS SECTION */}

            <div className="div-formgroup inputs">
              <div className="div-input">
                <label htmlFor="item-name">Name:</label>

                <input
                  id="item-name"
                  type="text"
                  value={item.name}
                  onChange={(e) =>
                    setItem({
                      ...item,
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div className="div-input">
                <label htmlFor="item-unit-price">Unit Price:</label>

                <input
                  id="item-unit-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={`Current - ${formatPrice(
                    initialItem.unitPrice,
                  )}`}
                  value={Number.isFinite(item.unitPrice) ? item.unitPrice : ""}
                  onChange={(e) =>
                    setItem({
                      ...item,
                      unitPrice:
                        e.target.value.trim() === ""
                          ? NaN
                          : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div
                style={{
                  display: "flex",
                  columnGap: "10px",
                }}
              >
                <div className="div-input">
                  <label htmlFor="item-code">Code:</label>

                  <input id="item-code" type="text" value="#0005" disabled />
                </div>

                <div className="div-input">
                  <label htmlFor="item-type">Type:</label>

                  <input
                    id="item-type"
                    type="text"
                    value="Flat-Rate"
                    disabled
                  />
                </div>
              </div>
            </div>

            {/* FORM ERROR SECTION */}

            <div className="div-formgroup errors" aria-live="polite">
              {errors.map((err) => (
                <p key={err} role="alert">
                  &#8226; {err}
                </p>
              ))}
            </div>

            {/* FORM ACTIONS SECTION */}

            <div className="div-formgroup actions">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>

              <button type="submit" className="btn orng" disabled={updating}>
                {updating ? "updating..." : "Update"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditItemModal;
