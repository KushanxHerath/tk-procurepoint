import {
    TableHeader,
    type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./DraftBills.css";

interface DraftBillRowProps {
    billId: string;
    billRows: any[];
    supplier: string;
}
function DraftBillRow() {
    return (
        <div className="container-tr">
            <div className="row al" style={{ width: "150px", flexGrow: 0 }}>
                {"101026-Jcx9u"}
            </div>
            <div className="row al" style={{ width: "150px", flexGrow: 0 }}>
                {"Unknown"}
            </div>
            <div
                className="row al"
                style={{
                    width: "200px",
                    flexGrow: 1,
                    flexShrink: 0,
                    overflow: "hidden",
                }}
            >
                {"ඔට්ටපාලු 2.5, රබර් 3.5"}
            </div>
            <div className="row ar" style={{ width: "200px", flexGrow: 0 }}>
                {"20 OCT 26"}
            </div>
            <div className="row ar" style={{ width: "200px", flexGrow: 0 }}>
                {"500.00"}
            </div>
        </div>
    );
}

function DraftBills() {
    const columns: Column[] = [
        { colName: "ID", width: "150px", flex: 0, alignment: "al" },
        { colName: "Supplier", width: "150px", flex: 0, alignment: "al" },
        { colName: "Items", width: "200px", flex: 1, alignment: "al" },
        { colName: "Created At", width: "200px", flex: 0, alignment: "ar" },
        { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
    ];
    return (
        <>
            <ButtonList>
                <button className="btn orng">+ Add Bill</button>
                <div style={{ flexGrow: 1 }}></div>
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />
                <DraftBillRow />
            </div>
        </>
    );
}

export default DraftBills;
