import React, { useState } from "react";
import type { Item } from "../../types/types";
import { createSingleItem } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";
import { formatPrice, roundToTwoDecimals } from "../../utility/formatting";

function AddItemModal({ onClose }: any) {
  const [isAdding, setIsAdding] = useState(false);
  const [errors, setErrrors] = useState<string[] | undefined>(undefined);
  const [item, setItem] = useState<Item>({
    name: "",
    type: "Flat-Rate",
    unitPrice: 500,
  });
  const [priceText, setPriceText] = useState<string>(() => formatPrice(500));

  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

  function handlePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
    setPriceText(raw);
    setItem({
      ...item,
      unitPrice: raw === "" ? NaN : Number(raw),
    });
  }

  function handlePriceBlur() {
    const parsed = Number(priceText);
    if (!Number.isFinite(parsed) || parsed < 0 || priceText.trim() === "") {
      setPriceText("0.00");
      setItem({ ...item, unitPrice: 0 });
      return;
    }
    const rounded = roundToTwoDecimals(parsed);
    setPriceText(formatPrice(rounded));
    setItem({ ...item, unitPrice: rounded });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const errors = [];
    if (!item.name.trim()) {
      errors.push("Please Enter a valid name for the item.");
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      errors.push("Please Enter a valid unit price for the item.");
    }

    setErrrors(errors);

    if (errors.length > 0) {
      return;
    }

    setIsAdding(true);
    try {
      const newItem = await createSingleItem({
        ...item,
        name: item.name.trim(),
        unitPrice: roundToTwoDecimals(item.unitPrice),
      });

      if (!newItem) {
        throw new Error("Failed to create the Item");
      }
      await loadItemsToStore(true);
      onClose();
    } catch {
      // handled by service
    }
    setIsAdding(false);
  }

  return (
    <div className="modal overlay edit">
      <div
        className="container-modal edit"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="div-header">
          <h3 id="add-item-title">Add Item</h3>
        </div>

        <div className="div-form modal">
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
                  type="text"
                  inputMode="decimal"
                  value={priceText}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                  onMouseUp={(e) => e.preventDefault()}
                  onChange={handlePriceChange}
                  onBlur={handlePriceBlur}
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
                  <input
                    id="item-code"
                    className="mono"
                    type="text"
                    value="#XXXX"
                    disabled
                  />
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
              {errors?.map((err) => (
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

              <button type="submit" className="btn orng" disabled={isAdding}>
                {isAdding ? "Adding Item..." : "Add Item"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AddItemModal;
