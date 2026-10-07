import {
  TableHeader,
  type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import "./Items.css";
import { items } from "../../../data";

function Items() {
  const columns: Column[] = [
    { colName: "Code", width: "100px", flex: 0, alignment: "al" },
    { colName: "Item", width: "", flex: 1, alignment: "al" },
    { colName: "Type", width: "100px", flex: 0, alignment: "ac" },
    { colName: "Unit Price", width: "100px", flex: 0, alignment: "ac" },
    { colName: "Last Modified", width: "250px", flex: 0, alignment: "ac" },
    { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
  ];

  const ItemTableRow = ({ item }: any) => (
    <div className="container-tr">
      <div
        className={`row ${columns[0].alignment}`}
        style={{
          flexGrow: columns[0].flex,
          width: columns[0].width,
        }}
      >
        {item.code}
      </div>
      <div
        className={`row ${columns[1].alignment}`}
        style={{
          flexGrow: columns[1].flex,
          width: columns[1].width,
        }}
      >
        {item.name}
      </div>
      <div
        className={`row ${columns[2].alignment}`}
        style={{
          flexGrow: columns[2].flex,
          width: columns[2].width,
        }}
      >
        {item.type}
      </div>
      <div
        className={`row ${columns[3].alignment}`}
        style={{
          flexGrow: columns[3].flex,
          width: columns[3].width,
        }}
      >
        {item.unitPrice}
      </div>
      <div
        className={`row ${columns[4].alignment}`}
        style={{
          flexGrow: columns[4].flex,
          width: columns[4].width,
        }}
      >
        {item.lastModified}
      </div>
      <div
        className={`row ${columns[5].alignment}`}
        style={{
          flexGrow: columns[5].flex,
          width: columns[5].width,
        }}
      >
        E / D
      </div>
    </div>
  );

  const generateTableRows = () => {
    return items.map((item, index) => <ItemTableRow key={index} item={item} />);
  };

  return (
    <>
      <ButtonList>
        <button className="btn orng">+ Add Item</button>
        <div style={{ flexGrow: 1 }}></div>
      </ButtonList>

      <div className="container-table">
        <TableHeader columns={columns} />
        {generateTableRows()}
      </div>
    </>
  );
}

export default Items;
