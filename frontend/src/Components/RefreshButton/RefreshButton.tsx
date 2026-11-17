import { RefreshCw } from "lucide-react";

interface RefreshButtonProps {
    onClickHandler: () => void;
    disabled?: boolean;
}

function RefreshButton({ onClickHandler, disabled = false }: RefreshButtonProps) {
    return (
        <button className="btn orng" onClick={onClickHandler} disabled={disabled}>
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
