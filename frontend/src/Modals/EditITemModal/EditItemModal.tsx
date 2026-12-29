import { useRef, useState } from "react";
import axios from "axios";
import { ShieldCheck } from "lucide-react";
import "./EditItemModal.css";
import type { Item } from "../../types/types";
import {
  formatItemCode,
  formatPrice,
  parsePriceInput,
  roundToTwoDecimals,
  stripPriceCommas,
} from "../../utility/formatting";
import { updateSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";
import { useAuthStore } from "../../stores/authStore";
import { usePermissionStore } from "../../stores/permissionStore";

interface EditItemModalProps {
  initialItem: Item;
  onClose: () => void;
}

const CONTINUOUS_CLICK_WINDOW_MS = 550;
const UNLOCK_CLICK_TARGET = 8;

function EditItemModal({ initialItem, onClose }: EditItemModalProps) {
  const initialDefaultPrice = roundToTwoDecimals(initialItem.unitPrice);
  const initialMinPrice = roundToTwoDecimals(
    initialItem.minUnitPrice ?? initialItem.unitPrice,
  );
  const initialMaxPrice = roundToTwoDecimals(
    initialItem.maxUnitPrice ?? initialItem.unitPrice,
  );

  const currentUserRole =
    useAuthStore((state) => state.user?.role) ?? "Cashier";
  const isOwner = currentUserRole === "Owner";
  const canEditName = usePermissionStore((state) => state.can("editItemName"));
  const canEditPriceDirect = usePermissionStore((state) =>
    state.can("editItemUnitPriceDirect"),
  );
  const canEditLimitsDirect = usePermissionStore((state) =>
    state.can("editItemLimitsDirect"),
  );

  const [item, setItem] = useState<Item>({
    ...initialItem,
    unitPrice: initialDefaultPrice,
    minUnitPrice: initialMinPrice,
    maxUnitPrice: initialMaxPrice,
  });

  const [priceText, setPriceText] = useState<string>(() =>
    formatPrice(initialDefaultPrice),
  );
  const [minPriceText, setMinPriceText] = useState<string>(() =>
    formatPrice(initialMinPrice),
  );
  const [maxPriceText, setMaxPriceText] = useState<string>(() =>
    formatPrice(initialMaxPrice),
  );

  // Separate 8-click continuous unlock states for Min Unit Price and Max Unit Price
  const [minUnlocked, setMinUnlocked] = useState<boolean>(
    isOwner || canEditLimitsDirect,
  );
  const [maxUnlocked, setMaxUnlocked] = useState<boolean>(
    isOwner || canEditLimitsDirect,
  );

  const minClickTrackRef = useRef<{ count: number; lastTime: number }>({
    count: 0,
    lastTime: 0,
  });
  const maxClickTrackRef = useRef<{ count: number; lastTime: number }>({
    count: 0,
    lastTime: 0,
  });

  const [authUsername, setAuthUsername] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [errors, setErrors] = useState<string[]>([]);
  const [updating, setUpdating] = useState(false);

  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

  const isNameChanged = item.name.trim() !== initialItem.name.trim();
  const isUnitPriceChanged =
    roundToTwoDecimals(item.unitPrice) !== initialDefaultPrice;
  const isMinChanged =
    roundToTwoDecimals(item.minUnitPrice ?? initialMinPrice) !==
    initialMinPrice;
  const isMaxChanged =
    roundToTwoDecimals(item.maxUnitPrice ?? initialMaxPrice) !==
    initialMaxPrice;
  const isMinMaxChanged = isMinChanged || isMaxChanged;
  const isAnyDataChanged =
    isNameChanged || isUnitPriceChanged || isMinMaxChanged;

  // Determine whether the credential form should be displayed dynamically from Role Permissions:
  // - Owner: always confirms with own Owner password (1 input)
  // - Others: asks for Owner credentials if Min/Max changed without limit permission;
  //   asks for Manager/Owner credentials if unit price changed without price permission.
  const needsLimitAuth = !isOwner && isMinMaxChanged && !canEditLimitsDirect;
  const needsPriceAuth =
    !isOwner && !isMinMaxChanged && isAnyDataChanged && !canEditPriceDirect;

  const showCredentialForm = isOwner || needsLimitAuth || needsPriceAuth;
  const requiresOwnerOnly = isOwner || needsLimitAuth;

  const authPermissionMessage = isOwner
    ? "Confirm with your Owner password to update this item"
    : requiresOwnerOnly
      ? "Authorized Owner Permission is required"
      : "Authorized Manager / Owner Permission is required";

  function handleLockedMinClick() {
    if (minUnlocked) return;
    const now = Date.now();
    const prev = minClickTrackRef.current;
    const nextCount =
      now - prev.lastTime <= CONTINUOUS_CLICK_WINDOW_MS ? prev.count + 1 : 1;
    minClickTrackRef.current = { count: nextCount, lastTime: now };
    if (nextCount >= UNLOCK_CLICK_TARGET) {
      setMinUnlocked(true);
    }
  }

  function handleLockedMaxClick() {
    if (maxUnlocked) return;
    const now = Date.now();
    const prev = maxClickTrackRef.current;
    const nextCount =
      now - prev.lastTime <= CONTINUOUS_CLICK_WINDOW_MS ? prev.count + 1 : 1;
    maxClickTrackRef.current = { count: nextCount, lastTime: now };
    if (nextCount >= UNLOCK_CLICK_TARGET) {
      setMaxUnlocked(true);
    }
  }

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

  function validateForm(): boolean {
    const newErrors: string[] = [];
    const unitPrice = roundToTwoDecimals(item.unitPrice);
    const minPrice = roundToTwoDecimals(item.minUnitPrice ?? NaN);
    const maxPrice = roundToTwoDecimals(item.maxUnitPrice ?? NaN);

    if (!item.name.trim()) {
      newErrors.push("Name is required.");
    }

    if (!Number.isFinite(item.unitPrice) || unitPrice <= 0) {
      newErrors.push("Enter a valid Default Unit Price.");
    }

    if (
      !Number.isFinite(item.minUnitPrice) ||
      !Number.isFinite(item.maxUnitPrice) ||
      minPrice < 0 ||
      maxPrice <= 0
    ) {
      newErrors.push("Enter valid Min and Max Unit Price limits.");
    } else if (minPrice > maxPrice) {
      newErrors.push("Min Unit Price cannot be greater than Max Unit Price.");
    } else if (unitPrice < minPrice || unitPrice > maxPrice) {
      newErrors.push(
        "Default Unit Price must be between Min Unit Price and Max Unit Price.",
      );
    }

    if (showCredentialForm) {
      if (!isOwner && !authUsername.trim()) {
        newErrors.push(
          requiresOwnerOnly
            ? "Owner username is required."
            : "Authorized username is required.",
        );
      }
      if (!authPassword) {
        newErrors.push(
          isOwner || requiresOwnerOnly
            ? "Owner password is required."
            : "Authorized password is required.",
        );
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
        name: canEditName ? item.name.trim() : initialItem.name.trim(),
        unitPrice: roundToTwoDecimals(item.unitPrice),
        minUnitPrice: roundToTwoDecimals(item.minUnitPrice ?? initialMinPrice),
        maxUnitPrice: roundToTwoDecimals(item.maxUnitPrice ?? initialMaxPrice),
      };

      if (showCredentialForm) {
        if (!isOwner) {
          payload.authUsername = authUsername.trim();
        }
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
          <p style={{ fontWeight: 500 }}>{initialItem.name}</p>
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
                  disabled={!canEditName}
                  onChange={(e) =>
                    setItem({
                      ...item,
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div className="div-input">
                <label htmlFor="item-unit-price">Default Unit Price:</label>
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
                <div
                  className="div-input"
                  onClick={handleLockedMinClick}
                  style={{
                    cursor: !minUnlocked ? "pointer" : undefined,
                  }}
                >
                  <label htmlFor="item-min-unit-price">Min Unit Price:</label>
                  <input
                    id="item-min-unit-price"
                    type="text"
                    inputMode="decimal"
                    value={minPriceText}
                    disabled={!minUnlocked}
                    style={{
                      pointerEvents: !minUnlocked ? "none" : undefined,
                    }}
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

                <div
                  className="div-input"
                  onClick={handleLockedMaxClick}
                  style={{
                    cursor: !maxUnlocked ? "pointer" : undefined,
                  }}
                >
                  <label htmlFor="item-max-unit-price">Max Unit Price:</label>
                  <input
                    id="item-max-unit-price"
                    type="text"
                    inputMode="decimal"
                    value={maxPriceText}
                    disabled={!maxUnlocked}
                    style={{
                      pointerEvents: !maxUnlocked ? "none" : undefined,
                    }}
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
              {showCredentialForm && (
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

                  {!isOwner && (
                    <div className="div-input">
                      <label htmlFor="auth-edit-username">
                        {requiresOwnerOnly ? "Owner Username:" : "Username:"}
                      </label>
                      <input
                        id="auth-edit-username"
                        type="text"
                        autoComplete="off"
                        placeholder={
                          requiresOwnerOnly
                            ? "Enter Owner username"
                            : "Enter Manager or Owner username"
                        }
                        value={authUsername}
                        onChange={(e) => setAuthUsername(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="div-input">
                    <label htmlFor="auth-edit-password">
                      {isOwner || requiresOwnerOnly
                        ? "Owner Password:"
                        : "Password:"}
                    </label>
                    <input
                      id="auth-edit-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder={
                        isOwner || requiresOwnerOnly
                          ? "Enter Owner password"
                          : "Enter password"
                      }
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
