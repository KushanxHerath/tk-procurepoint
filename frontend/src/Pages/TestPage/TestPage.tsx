import React, { useEffect, useState } from "react";
import "./TestPage.css";
import EditItemModal from "../../Modals/EditITemModal/EditItemModal";
import type { Item } from "../../types/types";
import { getSingleItemById } from "../../services/itemService";
import { useItemStore } from "../../stores/itemStore";

function TestPage() {
  // const [mockItem, setMockItem] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  const items = useItemStore((state) => state.items);
  console.log("Here are our items : ", items);
  const mockItem = items.find(
    (item) => item._id === "6ae4b2dd94c0d0f189beae97",
  );

  function openModal() {
    if (mockItem) {
      setEditingItem(mockItem);
    }
  }

  function closeModal() {
    setEditingItem(null);
  }

  return (
    <div style={{ height: "600px" }}>
      <button onClick={openModal} disabled={!mockItem}>
        Open Modal
      </button>

      {editingItem && (
        <EditItemModal onClose={closeModal} initialItem={editingItem} />
      )}
    </div>
  );
}

export default TestPage;
