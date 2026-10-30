// import TableHeader from '../../Components/TableHeader/TableHeader'
import { TableHeader } from "../../Components/TableHeader/TableHeader";
import type { Column } from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./POB.css";

function POB() {
  const columns: Column[] = [
    { colName: "No", width: "50px", flex: 0, alignment: "al" },
    { colName: "Item Name", flex: 1, alignment: "al" },
    { colName: "Qty", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Billed U.Price", width: "150px", flex: 0, alignment: "ac" },
    { colName: "Total", width: "200px", flex: 0, alignment: "ar" },
  ];

  const POBTableRow = ({ no, item }: any) => (
    <div className="container-tr">
      <div className="row al" style={{ flexGrow: 0, width: "50px" }}>
        {no}
      </div>
      <div className="row al" style={{ flexGrow: 1 }}>
        {item.name}
      </div>
      <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
        {item.qty}
      </div>
      <div className="row ac" style={{ flexGrow: 0, width: "150px" }}>
        {item.billedUnitPrice}
      </div>
      <div className="row ar" style={{ flexGrow: 0, width: "200px" }}>
        {item.qty * item.billedUnitPrice}
      </div>
    </div>
  );

  return (
    <>
      <ButtonList>
        <button className="btn orng">+ Add Item</button>
        <div style={{ flexGrow: 1 }}></div>
        <button className="btn bo">Save as Draft</button>
        <button className="btn bo">Create New Bill</button>
        <button className="btn orng lft">Save & Print</button>
      </ButtonList>
      <div className="container-table">
        <TableHeader columns={columns} />
      </div>
    </>
  );
}

export default POB;
