import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListChecks, Search, X } from "lucide-react";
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
import { matchesItemPhoneticQuery } from "../../utility/sinhalaPhonetics";
import { useItemStore } from "../../stores/itemStore";
import { useAuthStore } from "../../stores/authStore";
import RefreshButton from "../../Components/RefreshButton/RefreshButton";
import EditButton from "../../Components/EditButton/EditButton";
import DeleteButton from "../../Components/DeleteButton/DeleteButton";
import EditItemModal from "../../Modals/EditITemModal/EditItemModal";
import DeleteItemModal from "../../Modals/DeleteItemModal/DeleteItemModal";
import AddItemModal from "../../Modals/AddItemModal/AddItemModal";

function Items() {
  const navigate = useNavigate();
  const [editingItem, setEditingItem] = useState<Item | undefined>(undefined);
  const [deletingItem, setDeletingItem] = useState<Item | undefined>(undefined);
  const [addingItem, setAddingItem] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const items = useItemStore((state) => state.items);
  const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
  const currentUserRole =
    useAuthStore((state) => state.user?.role) ?? "Cashier";
  const isOwner = currentUserRole === "Owner";

  const columns: Column[] = [
    { colName: "No.", width: "65px", flex: 0, alignment: "al" },
    { colName: "Code", width: "100px", flex: 0, alignment: "al" },
    { colName: "Item", width: "", flex: 1, alignment: "al" },
    { colName: "Type", width: "120px", flex: 0, alignment: "ac" },
    { colName: "Unit Price", width: "130px", flex: 0, alignment: "ar" },
    { colName: "Last Modified", width: "230px", flex: 0, alignment: "ac" },
    { colName: "Edit/Delete", width: "150px", flex: 0, alignment: "ac" },
  ];

  const filteredItems = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return items;

    const codeQuery = trimmed.replace(/^#/, "").toLowerCase();

    return items.filter((item) => {
      const formattedCode = formatItemCode(item.code ?? 0).toLowerCase();
      if (formattedCode.includes(codeQuery)) return true;
      return matchesItemPhoneticQuery(item.name, trimmed);
    });
  }, [items, searchQuery]);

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
      {isOwner && addingItem && (
        <AddItemModal onClose={() => setAddingItem(false)} />
      )}

      <ButtonList>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {isOwner && (
            <button
              type="button"
              className="btn orng"
              onClick={() => setAddingItem(true)}
            >
              + Add Item
            </button>
          )}
          <button
            type="button"
            className="btn bo"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => navigate("/items/edit-multiple/default-uprice")}
          >
            <ListChecks size={16} />
            <span>Edit Multiple Prices</span>
          </button>
        </div>

        <div style={{ flexGrow: 1 }} />

        <div className="page-search-wrapper">
          <span className="page-search-icon">
            <Search size={16} />
          </span>
          <input
            type="text"
            className="page-search-input"
            placeholder="Search items by name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="page-search-clear"
              aria-label="Clear search"
              onClick={() => setSearchQuery("")}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div style={{ flexGrow: 1 }} />

        <RefreshButton onClickHandler={refreshItems} />
      </ButtonList>

      <div className="container-table">
        <TableHeader columns={columns} />
        {filteredItems.length === 0 ? (
          <div className="table-empty-state">No result found</div>
        ) : (
          filteredItems.map((item, index) => (
            <ItemTableRow
              key={item._id || index}
              item={item}
              rowNo={index + 1}
            />
          ))
        )}
      </div>

      <div className="table-footer-bar">
        <div className="table-records-count">
          {filteredItems.length}{" "}
          {filteredItems.length === 1 ? "item" : "items"} found
        </div>
      </div>
    </>
  );
}

export default Items;
