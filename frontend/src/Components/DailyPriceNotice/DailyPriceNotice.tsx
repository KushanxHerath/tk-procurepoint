import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, Sun, X } from "lucide-react";
import {
    getComputerTodayDateStr,
    useDailyPriceStore,
} from "../../stores/dailyPriceStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";
import "./DailyPriceNotice.css";

function DailyPriceNotice() {
    const navigate = useNavigate();
    const hasLoaded = useDailyPriceStore((state) => state.hasLoaded);
    const isDoneForToday = useDailyPriceStore((state) => state.isDoneForToday);
    const isDismissedForSession = useDailyPriceStore(
        (state) => state.isDismissedForSession,
    );
    const checkTodayStatus = useDailyPriceStore(
        (state) => state.checkTodayStatus,
    );
    const markAlreadyDone = useDailyPriceStore(
        (state) => state.markAlreadyDone,
    );
    const dismissForSession = useDailyPriceStore(
        (state) => state.dismissForSession,
    );

    const [marking, setMarking] = useState(false);
    const canMarkDone = usePermissionStore((state) =>
        state.can("markDailyPricesDone"),
    );

    useEffect(() => {
        checkTodayStatus();

        const handleDateRecheck = () => {
            if (document.visibilityState === "hidden") return;
            const currentLocalDate = getComputerTodayDateStr();
            const lastChecked = useDailyPriceStore.getState().checkedDate;
            if (lastChecked !== currentLocalDate) {
                checkTodayStatus();
            }
        };

        window.addEventListener("focus", handleDateRecheck);
        document.addEventListener("visibilitychange", handleDateRecheck);
        return () => {
            window.removeEventListener("focus", handleDateRecheck);
            document.removeEventListener("visibilitychange", handleDateRecheck);
        };
    }, [checkTodayStatus]);

    if (!hasLoaded || isDoneForToday || isDismissedForSession) {
        return null;
    }

    async function handleAlready() {
        setMarking(true);
        try {
            await markAlreadyDone();
            showSuccessToast(
                "Marked today's unit prices as already updated for all staff.",
            );
        } catch {
            showErrorToast("Failed to update daily pricing status.");
        } finally {
            setMarking(false);
        }
    }

    return (
        <div className="daily-price-notice" role="region" aria-label="Daily Price Reminder">
            <div className="dpn-left">
                <div className="dpn-icon-badge">
                    <Sun size={20} strokeWidth={2.2} />
                </div>
                <div className="dpn-text">
                    <div className="dpn-heading">Welcome to a new day!</div>
                    <div className="dpn-message">
                        Start by updating unit prices.
                    </div>
                </div>
            </div>

            <div className="dpn-actions">
                <button
                    type="button"
                    className="btn orng dpn-btn"
                    onClick={() =>
                        navigate("/items/edit-multiple/default-uprice")
                    }
                >
                    <span>Let&apos;s Go</span>
                    <ArrowRight size={15} />
                </button>

                {canMarkDone && (
                    <button
                        type="button"
                        className="btn bo dpn-btn"
                        disabled={marking}
                        onClick={handleAlready}
                    >
                        <Check size={15} />
                        <span>{marking ? "Saving..." : "Already"}</span>
                    </button>
                )}

                <button
                    type="button"
                    className="dpn-close-btn"
                    aria-label="Dismiss reminder for this session"
                    title="Dismiss for this session"
                    onClick={dismissForSession}
                >
                    <X size={16} />
                </button>
            </div>
        </div>
    );
}

export default DailyPriceNotice;
