import {
  TableHeader,
  type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./Items.css";

function Items() {
  const columns: Column[] = [
    { colName: "Code", width: "150px", flex: 0, alignment: "al" },
    { colName: "Item", width: "", flex: 1, alignment: "al" },
    { colName: "Type", width: "150px", flex: 0, alignment: "al" },
    { colName: "Unit Price", width: "200px", flex: 0, alignment: "al" },
    { colName: "Last Modified", width: "200px", flex: 0, alignment: "al" },
    { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
  ];
  return (
    <>
      <ButtonList>
        <button className="btn orng">+ Add Item</button>
        <div style={{ flexGrow: 1 }}></div>
      </ButtonList>

      <div className="container-table">
        <TableHeader columns={columns} />
      </div>
    </>
  );
}

export default Items;
