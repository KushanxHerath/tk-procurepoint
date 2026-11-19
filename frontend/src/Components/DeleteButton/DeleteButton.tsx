import { Trash } from "lucide-react";
interface DeleteButtonProps {
  onClickFunction: () => void;
}

function DeleteButton({ onClickFunction }: DeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={onClickFunction}
      className="btn danger btn-delete"
      style={{ width: "30px", height: "25px", padding: 0 }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
        }}
      >
        <Trash size={15} />
      </div>
    </button>
  );
}

export default DeleteButton;
