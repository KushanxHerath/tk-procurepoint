import { RefreshCw } from "lucide-react";

interface RefreshButtonProps {
    onClickHandler: () => void;
}

function RefreshButton({ onClickHandler }: RefreshButtonProps) {
    return (
        <button className="btn orng" onClick={onClickHandler}>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <RefreshCw />
            </div>
        </button>
    );
}

export default RefreshButton;
