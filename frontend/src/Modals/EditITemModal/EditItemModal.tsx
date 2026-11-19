import { useState } from "react";
import axios from "axios";
import { ShieldCheck } from "lucide-react";
import "./EditItemModal.css";
import type { Item } from "../../types/types";
import {
  formatItemCode,
  formatPrice,
  roundToTwoDecimals,
} from "../../utility/formatting";
import { updateSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";
import { useAuthStore } from "../../stores/authStore";

interface EditItemModalProps {
  initialItem: Item;
  onClose: () => void;
}

function EditItemModal({ initialItem, onClose }: EditItemModalProps) {
  const [item, setItem] = useState<Item>({
    ...initialItem,
    unitPrice: roundToTwoDecimals(initialItem.unitPrice),
  });
  const [priceText, setPriceText] = useState<string>(() =>
    formatPrice(roundToTwoDecimals(initialItem.unitPrice)),
  );
  const [authUsername, setAuthUsername] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [errors, setErrors] = useState<string[]>([]);
  const [updating, setUpdating] = useState(false);

  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
  const currentUserRole =
    useAuthStore((state) => state.user?.role) ?? "Cashier";

  const isNameChanged = item.name.trim() !== initialItem.name.trim();

  // Determine whether credential verification is required and what message to show
  const requiresAuthCredentials =
    currentUserRole === "Cashier" ||
    (currentUserRole === "Manager" && isNameChanged);

  const authPermissionMessage =
    currentUserRole === "Manager"
      ? "Authorized Owner Permission is required to change the name of an item"
      : isNameChanged
        ? "Authorized Owner Permission is required"
        : "Authorized Manager / Owner Permission is required";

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

  function validateForm(): boolean {
    const newErrors: string[] = [];

    if (!item.name.trim()) {
      newErrors.push("Name is required.");
    }

    if (!Number.isFinite(item.unitPrice) || item.unitPrice <= 0) {
      newErrors.push("Enter a valid Unit Price.");
    }

    if (requiresAuthCredentials) {
      if (!authUsername.trim()) {
        newErrors.push("Authorized username is required.");
      }
      if (!authPassword) {
        newErrors.push("Authorized password is required.");
      }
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

      const payload: Record<string, unknown> = {
        name: item.name.trim(),
        unitPrice: roundToTwoDecimals(item.unitPrice),
      };

      if (requiresAuthCredentials) {
        payload.authUsername = authUsername.trim();
        payload.authPassword = authPassword;
      }

      await updateSingleItemById(initialItem._id, payload);
      await loadItemsToStore(true);
      setUpdating(false);
      onClose();
    } catch (err: unknown) {
      let message = "Failed to update item.";
      if (axios.isAxiosError(err)) {
        message = err.response?.data?.message || err.message || message;
      } else if (err instanceof Error) {
        message = err.message;
      }
      setErrors([message]);
      setUpdating(false);
    }
  }

  return (
    <div className="modal overlay edit">
      <div
        className="container-modal edit"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-item-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="div-header">
          <h3 id="edit-item-title">Edit Item</h3>
          <p>{initialItem.name}</p>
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
                  placeholder={`Current - ${formatPrice(
                    initialItem.unitPrice,
                  )}`}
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
                    value={`#${formatItemCode(initialItem.code ?? 0)}`}
                    disabled
                  />
                </div>

                <div className="div-input">
                  <label htmlFor="item-type">Type:</label>
                  <input
                    id="item-type"
                    type="text"
                    value={initialItem.type || "Flat-Rate"}
                    disabled
                  />
                </div>
              </div>

              {/* AUTHORIZED CREDENTIAL FORM */}
              {requiresAuthCredentials && (
                <div className="auth-credential-box">
                  <div className="auth-credential-header">
                    <ShieldCheck
                      size={18}
                      className="auth-credential-icon"
                    />
                    <span className="auth-credential-title">
                      {authPermissionMessage}
                    </span>
                  </div>

                  <div className="div-input">
                    <label htmlFor="auth-edit-username">Username:</label>
                    <input
                      id="auth-edit-username"
                      type="text"
                      autoComplete="off"
                      placeholder={
                        currentUserRole === "Manager" || isNameChanged
                          ? "Enter Owner username"
                          : "Enter Manager or Owner username"
                      }
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                    />
                  </div>

                  <div className="div-input">
                    <label htmlFor="auth-edit-password">Password:</label>
                    <input
                      id="auth-edit-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                    />
                  </div>
                </div>
              )}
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
                {updating ? "Updating..." : "Update"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditItemModal;
