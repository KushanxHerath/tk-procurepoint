import { AlertTriangle, X } from "lucide-react";
import type { BillRowToCreate } from "../../types/billTypes";

interface CreditSwitchModalProps {
    nonCreditItems: BillRowToCreate[];
    newDraftBillId: string;
    onMoveToDraft: () => void;
    onRemoveItems: () => void;
    onCancel: () => void;
}

function CreditSwitchModal({
    nonCreditItems,
    newDraftBillId,
    onMoveToDraft,
    onRemoveItems,
    onCancel,
}: CreditSwitchModalProps) {
    return (
        <div className="modal overlay" onClick={onCancel}>
            <div
                className="container-modal edit"
                style={{ width: "510px", maxWidth: "94vw" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="credit-switch-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className="div-header"
                    style={{
                        position: "relative",
                        padding: "16px 44px 14px 20px",
                        textAlign: "left",
                    }}
                >
                    <h3
                        id="credit-switch-title"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                        }}
                    >
                        <AlertTriangle size={20} color="#d97706" />
                        <span>Cannot Switch Directly to Credit</span>
                    </h3>
                    <button
                        type="button"
                        className="page-search-clear"
                        style={{ position: "absolute", top: "12px", right: "12px" }}
                        aria-label="Close"
                        onClick={onCancel}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div
                    className="div-form modal"
                    style={{
                        padding: "18px 20px 20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "14px",
                    }}
                >
                    <p
                        style={{
                            fontSize: "14px",
                            fontWeight: 500,
                            color: "#3b322b",
                            margin: 0,
                        }}
                    >
                        There are some items which can not be purchased on
                        credit:
                    </p>

                    <div
                        style={{
                            backgroundColor: "#fff7ed",
                            border: "1px solid #fed7aa",
                            borderRadius: "6px",
                            padding: "10px 14px",
                            maxHeight: "140px",
                            overflowY: "auto",
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                        }}
                    >
                        {nonCreditItems.map((row, idx) => (
                            <div
                                key={`${row.item_id}-${idx}`}
                                style={{
                                    fontSize: "13.5px",
                                    fontWeight: 500,
                                    color: "#9a3412",
                                }}
                            >
                                &bull; {row.itemName}
                            </div>
                        ))}
                    </div>

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "9px",
                            marginTop: "2px",
                        }}
                    >
                        <button
                            type="button"
                            className="btn orng"
                            style={{
                                width: "100%",
                                padding: "10px 14px",
                                fontSize: "13.5px",
                                lineHeight: 1.35,
                                textAlign: "center",
                            }}
                            onClick={onMoveToDraft}
                        >
                            Move non-credit-purchasable items to a new draft
                            bill &apos;
                            <span className="mono bill-id-text">
                                {newDraftBillId}
                            </span>
                            &apos;.
                        </button>

                        <button
                            type="button"
                            className="btn danger"
                            style={{
                                width: "100%",
                                padding: "10px 14px",
                                fontSize: "13.5px",
                                lineHeight: 1.35,
                                textAlign: "center",
                            }}
                            onClick={onRemoveItems}
                        >
                            Remove non-credit-purchasable items from the
                            existing list.
                        </button>

                        <button
                            type="button"
                            className="btn"
                            style={{
                                width: "100%",
                                padding: "9px 14px",
                                fontSize: "13.5px",
                            }}
                            onClick={onCancel}
                        >
                            Cancel - Keep as a cash purchase
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CreditSwitchModal;
