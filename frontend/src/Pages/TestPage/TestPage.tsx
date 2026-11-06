import { useRef } from "react";
import "./TestPage.css";
import { deleteDraftBill } from "../../stores/draftBills";
import { useBillStore } from "../../stores/billStore";
import { useNavigate } from "react-router-dom";

function TestPage() {
    const billIdRef = useRef<HTMLInputElement>(null);
    const loadNewBill = useBillStore((state) => state.loadNewBill);

    const navigate = useNavigate();

    function loadDraftBill() {
        loadNewBill(
            JSON.parse(localStorage.getItem("localDraftBills") || "[]").find(
                (bill: any) => bill.billId === billIdRef.current?.value,
            ),
        );
        navigate("/");
    }

    return (
        <div style={{ height: "600px" }}>
            <input type="text" ref={billIdRef} />
            <button
                onClick={() => {
                    deleteDraftBill(billIdRef?.current?.value ?? "");
                }}
            >
                Delete Draft Bill
            </button>
            <button onClick={loadDraftBill}>Load Draft Bill</button>
        </div>
    );
}

export default TestPage;
