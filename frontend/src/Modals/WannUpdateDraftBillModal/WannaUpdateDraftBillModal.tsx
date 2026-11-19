import { X } from "lucide-react";

interface WannaUpdateDraftBillModalProps {
    isDraft?: boolean;
    onCancel: () => void;
    onNo: () => void;
    onYes: () => void;
}

function WannaUpdateDraftBillModal({
    isDraft = false,
    onCancel,
    onNo,
    onYes,
}: WannaUpdateDraftBillModalProps) {
    return (
        <div className="modal overlay" onClick={onCancel}>
            <div
                className="container-modal updateDraftBill"
                style={{ width: "420px", position: "relative" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="updateDraftBill-title"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    aria-label="Close modal"
                    onClick={onCancel}
                    style={{
                        position: "absolute",
                        top: "10px",
                        right: "10px",
                        width: "28px",
                        height: "28px",
                        borderRadius: "6px",
                        border: "1px solid #e5d5c3",
                        backgroundColor: "#ffffff",
                        color: "#8b7d75",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        transition:
                            "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#fde2cf";
                        e.currentTarget.style.color = "#fd6100";
                        e.currentTarget.style.borderColor = "#fd6100";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "#ffffff";
                        e.currentTarget.style.color = "#8b7d75";
                        e.currentTarget.style.borderColor = "#e5d5c3";
                    }}
                >
                    <X size={16} />
                </button>

                <div
                    className="div-header"
                    style={{ padding: "32px 24px 24px", gap: "8px" }}
                >
                    <h3
                        id="updateDraftBill-title"
                        style={{ fontSize: "18px", color: "#141414" }}
                    >
                        You are Going to Create a New Invoice
                    </h3>
                    <h4
                        style={{
                            fontSize: "14px",
                            fontWeight: 400,
                            color: "#574c45",
                            lineHeight: 1.45,
                        }}
                    >
                        Do you want to save the changes before creating the new
                        bill?
                    </h4>
                </div>

                <div
                    className="div-formgroup actions"
                    style={{ padding: "20px 24px", columnGap: "12px" }}
                >
                    <button
                        type="button"
                        className="btn bo"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button type="button" className="btn bo" onClick={onNo}>
                        No Need
                    </button>

                    <button type="button" className="btn orng" onClick={onYes}>
                        {isDraft ? "Update" : "Save"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default WannaUpdateDraftBillModal;
