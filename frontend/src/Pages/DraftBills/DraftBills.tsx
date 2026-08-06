import {
  TableHeader,
  type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./DraftBills.css";

function DraftBills() {
  const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Supplier", width: "150px", flex: 0, alignment: "al" },
    { colName: "Items", width: "150px", flex: 1, alignment: "al" },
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
      </div>
    </>
  );
}

export default DraftBills;
