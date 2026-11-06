import { Pen } from "lucide-react";

interface EditButtonProps {
    onClickFunction: () => void;
}

function EditButton({ onClickFunction }: EditButtonProps) {
    return (
        <button
            onClick={onClickFunction}
            className="btn orng btn-edit"
            style={{
                width: "30px",
                height: "25px",
                padding: 0,
                marginRight: "5px",
            }}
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
                <Pen size={15} />
            </div>
        </button>
    );
}
export default EditButton;
