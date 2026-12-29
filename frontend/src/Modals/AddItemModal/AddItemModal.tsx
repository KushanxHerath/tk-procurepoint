import React, { useState } from "react";
import axios from "axios";
import type { Item } from "../../types/types";
import { createSingleItem } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";
import {
  formatPrice,
  parsePriceInput,
  roundToTwoDecimals,
  stripPriceCommas,
} from "../../utility/formatting";

function AddItemModal({ onClose }: { onClose: () => void }) {
  const [isAdding, setIsAdding] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [item, setItem] = useState<Item>({
    name: "",
    type: "Flat-Rate",
    unitPrice: 500,
    minUnitPrice: 400,
    maxUnitPrice: 600,
  });

  const [priceText, setPriceText] = useState<string>(() => formatPrice(500));
  const [minPriceText, setMinPriceText] = useState<string>(() =>
    formatPrice(400),
  );
  const [maxPriceText, setMaxPriceText] = useState<string>(() =>
    formatPrice(600),
  );

  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

  function handleDecimalChange(
    rawInput: string,
    setText: (val: string) => void,
    field: "unitPrice" | "minUnitPrice" | "maxUnitPrice",
  ) {
    const raw = stripPriceCommas(rawInput);
    if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
    setText(raw);
    setItem((prev) => ({
      ...prev,
      [field]: raw === "" ? NaN : Number(raw),
    }));
  }

  function handleDecimalBlur(
    text: string,
    setText: (val: string) => void,
    field: "unitPrice" | "minUnitPrice" | "maxUnitPrice",
  ) {
    const parsed = parsePriceInput(text);
    if (!Number.isFinite(parsed) || parsed < 0 || stripPriceCommas(text).trim() === "") {
      setText("0.00");
      setItem((prev) => ({ ...prev, [field]: 0 }));
      return;
    }
    const rounded = roundToTwoDecimals(parsed);
    setText(formatPrice(rounded));
    setItem((prev) => ({ ...prev, [field]: rounded }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const newErrors: string[] = [];
    const unitPrice = roundToTwoDecimals(item.unitPrice);
    const minPrice = roundToTwoDecimals(item.minUnitPrice ?? NaN);
    const maxPrice = roundToTwoDecimals(item.maxUnitPrice ?? NaN);

    if (!item.name.trim()) {
      newErrors.push("Please enter a valid name for the item.");
    }

    if (!Number.isFinite(item.unitPrice) || unitPrice <= 0) {
      newErrors.push("Please enter a valid Default Unit Price.");
    }

    if (
      !Number.isFinite(item.minUnitPrice) ||
      !Number.isFinite(item.maxUnitPrice) ||
      minPrice < 0 ||
      maxPrice <= 0
    ) {
      newErrors.push("Please enter valid Min and Max Unit Price limits.");
    } else if (minPrice > maxPrice) {
      newErrors.push("Min Unit Price cannot be greater than Max Unit Price.");
    } else if (unitPrice < minPrice || unitPrice > maxPrice) {
      newErrors.push(
        "Default Unit Price must be between Min Unit Price and Max Unit Price.",
      );
    }

    setErrors(newErrors);

    if (newErrors.length > 0) {
      return;
    }

    setIsAdding(true);
    try {
      const newItem = await createSingleItem({
        ...item,
        name: item.name.trim(),
        unitPrice,
        minUnitPrice: minPrice,
        maxUnitPrice: maxPrice,
      });

      if (!newItem) {
        throw new Error("Failed to create the Item.");
      }
      await loadItemsToStore(true);
      onClose();
    } catch (err: unknown) {
      let message = "Failed to create item.";
      if (axios.isAxiosError(err)) {
        message = err.response?.data?.message || err.message || message;
      } else if (err instanceof Error) {
        message = err.message;
      }
      setErrors([message]);
    } finally {
      setIsAdding(false);
    }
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
            <div className="div-formgroup inputs">
              <div className="div-input">
                <label htmlFor="add-item-name">Name:</label>
                <input
                  id="add-item-name"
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
                <label htmlFor="add-item-unit-price">Default Unit Price:</label>
                <input
                  id="add-item-unit-price"
                  type="text"
                  inputMode="decimal"
                  value={priceText}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                  onMouseUp={(e) => e.preventDefault()}
                  onChange={(e) =>
                    handleDecimalChange(
                      e.target.value,
                      setPriceText,
                      "unitPrice",
                    )
                  }
                  onBlur={() =>
                    handleDecimalBlur(priceText, setPriceText, "unitPrice")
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
                  <label htmlFor="add-item-min-price">Min Unit Price:</label>
                  <input
                    id="add-item-min-price"
                    type="text"
                    inputMode="decimal"
                    value={minPriceText}
                    onFocus={(e) => e.currentTarget.select()}
                    onClick={(e) => e.currentTarget.select()}
                    onMouseUp={(e) => e.preventDefault()}
                    onChange={(e) =>
                      handleDecimalChange(
                        e.target.value,
                        setMinPriceText,
                        "minUnitPrice",
                      )
                    }
                    onBlur={() =>
                      handleDecimalBlur(
                        minPriceText,
                        setMinPriceText,
                        "minUnitPrice",
                      )
                    }
                  />
                </div>

                <div className="div-input">
                  <label htmlFor="add-item-max-price">Max Unit Price:</label>
                  <input
                    id="add-item-max-price"
                    type="text"
                    inputMode="decimal"
                    value={maxPriceText}
                    onFocus={(e) => e.currentTarget.select()}
                    onClick={(e) => e.currentTarget.select()}
                    onMouseUp={(e) => e.preventDefault()}
                    onChange={(e) =>
                      handleDecimalChange(
                        e.target.value,
                        setMaxPriceText,
                        "maxUnitPrice",
                      )
                    }
                    onBlur={() =>
                      handleDecimalBlur(
                        maxPriceText,
                        setMaxPriceText,
                        "maxUnitPrice",
                      )
                    }
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  columnGap: "10px",
                }}
              >
                <div className="div-input">
                  <label htmlFor="add-item-code">Code:</label>
                  <input
                    id="add-item-code"
                    className="mono"
                    type="text"
                    value="#XXXX"
                    disabled
                  />
                </div>

                <div className="div-input">
                  <label htmlFor="add-item-type">Type:</label>
                  <input
                    id="add-item-type"
                    type="text"
                    value="Flat-Rate"
                    disabled
                  />
                </div>
              </div>
            </div>

            <div className="div-formgroup errors" aria-live="polite">
              {errors.map((err) => (
                <p key={err} role="alert">
                  &#8226; {err}
                </p>
              ))}
            </div>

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
