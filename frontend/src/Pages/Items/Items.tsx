import {
  TableHeader,
  type Column,
} from "../../Components/TableHeader/TableHeader";
import ButtonList from "../../Layouts/ButtonList/ButtonList";
import type { Item } from "../../types/types";
import "./Items.css";
import {
  formatDate,
  formatItemCode,
  formatPrice,
  formatRowNumber,
} from "../../utility/formatting";
import { useItemStore } from "../../stores/itemStore";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import EditButton from "../../Components/EditButton/EditButton";
import DeleteButton from "../../Components/DeleteButton/DeleteButton";
import { useState } from "react";
import EditItemModal from "../../Modals/EditITemModal/EditItemModal";
import DeleteItemModal from "../../Modals/DeleteItemModal/DeleteItemModal";
import AddItemModal from "../../Modals/AddItemModal/AddItemModal";

function Items() {
  const [editingItem, setEditingItem] = useState<Item | undefined>(undefined);
  const [deletingItem, setDeletingItem] = useState<Item | undefined>(undefined);
  const [addingItem, setAddingItem] = useState(false);

  const items = useItemStore((state) => state.items);
  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);

  const columns: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Code", width: "100px", flex: 0, alignment: "al" },
    { colName: "Item", width: "", flex: 1, alignment: "al" },
    { colName: "Type", width: "120px", flex: 0, alignment: "ac" },
    { colName: "Unit Price", width: "130px", flex: 0, alignment: "ar" },
    { colName: "Last Modified", width: "230px", flex: 0, alignment: "ac" },
    { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
  ];

  function openDeletingModal(item: Item) {
    setDeletingItem(item);
  }

  function closeDeletingItem() {
    setDeletingItem(undefined);
  }

  function openEditingModal(item: Item) {
    setEditingItem(item);
  }

  function closeEditingModal() {
    setEditingItem(undefined);
  }

  const ItemTableRow = ({ item, rowNo }: { item: Item; rowNo: number }) => (
    <div className="container-tr">
      <div
        className={`row mono ${columns[0].alignment}`}
        style={{
          flexGrow: columns[0].flex,
          width: columns[0].width,
        }}
      >
        {formatRowNumber(rowNo)}
      </div>
      <div
        className={`row mono ${columns[1].alignment}`}
        style={{
          flexGrow: columns[1].flex,
          width: columns[1].width,
        }}
      >
        {formatItemCode(item.code ?? 0)}
      </div>
      <div
        className={`row ${columns[2].alignment}`}
        style={{
          flexGrow: columns[2].flex,
          width: columns[2].width,
        }}
      >
        {item.name}
      </div>
      <div
        className={`row ${columns[3].alignment}`}
        style={{
          flexGrow: columns[3].flex,
          width: columns[3].width,
        }}
      >
        {item.type}
      </div>
      <div
        className={`row ${columns[4].alignment}`}
        style={{
          flexGrow: columns[4].flex,
          width: columns[4].width,
        }}
      >
        {formatPrice(item.unitPrice)}
      </div>
      <div
        className={`row ${columns[5].alignment}`}
        style={{
          flexGrow: columns[5].flex,
          width: columns[5].width,
        }}
      >
        {formatDate(item.updatedAt ?? "")}
      </div>
      <div
        className={`row ${columns[6].alignment}`}
        style={{
          flexGrow: columns[6].flex,
          width: columns[6].width,
        }}
      >
        <EditButton onClickFunction={() => openEditingModal(item)} />
        <DeleteButton onClickFunction={() => openDeletingModal(item)} />
      </div>
    </div>
  );

  const generateTableRows = () => {
    return items.map((item, index) => (
      <ItemTableRow key={item._id || index} item={item} rowNo={index + 1} />
    ));
  };

  const refreshItems = () => {
    loadItemsToStore(true);
  };

  return (
    <>
      {editingItem && (
        <EditItemModal onClose={closeEditingModal} initialItem={editingItem} />
      )}
      {deletingItem && (
        <DeleteItemModal onClose={closeDeletingItem} item={deletingItem} />
      )}
      {addingItem && <AddItemModal onClose={() => setAddingItem(false)} />}

      <ButtonList>
        <button
          type="button"
          className="btn orng"
          onClick={() => setAddingItem(true)}
        >
          + Add Item
        </button>
        <div style={{ flexGrow: 1 }}></div>
        <RefreshButton onClickHandler={refreshItems} />
      </ButtonList>

      <div className="container-table">
        <TableHeader columns={columns} />
        {generateTableRows()}
      </div>

      <div className="table-footer-bar">
        <div className="table-records-count">
          {items.length} {items.length === 1 ? "item" : "items"} found
        </div>
      </div>
    </>
  );
}

export default Items;
