import { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    Crown,
    LogOut,
    ShieldCheck,
    User as UserIcon,
    UserCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { usePrintConfigStore } from "../../stores/printConfigStore";
import "./Header.css";

function Header() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const refreshProfile = useAuthStore((state) => state.refreshProfile);

    const qzConnected = usePrintConfigStore((state) => state.qzConnected);
    const checkQzConnection = usePrintConfigStore(
        (state) => state.checkQzConnection,
    );

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [showQzTooltip, setShowQzTooltip] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const qzHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Sync user profile and QZ Tray status on mount
    useEffect(() => {
        refreshProfile();
        checkQzConnection();
        const interval = setInterval(() => {
            if (!usePrintConfigStore.getState().qzConnected) {
                checkQzConnection();
            }
        }, 12000);
        return () => clearInterval(interval);
    }, [refreshProfile, checkQzConnection]);

    // Close profile dropdown on outside click
    useEffect(() => {
        if (!dropdownOpen) return;
        const handleOutsideClick = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () =>
            document.removeEventListener("mousedown", handleOutsideClick);
    }, [dropdownOpen]);

    const handleQzMouseEnter = () => {
        if (qzHoverTimerRef.current) clearTimeout(qzHoverTimerRef.current);
        qzHoverTimerRef.current = setTimeout(() => {
            setShowQzTooltip(true);
        }, 5000);
    };

    const handleQzMouseLeave = () => {
        if (qzHoverTimerRef.current) {
            clearTimeout(qzHoverTimerRef.current);
            qzHoverTimerRef.current = null;
        }
        setShowQzTooltip(false);
    };

    const handleLogout = () => {
        setDropdownOpen(false);
        logout();
        navigate("/login", { replace: true });
    };

    const role = user?.role || "Cashier";
    const roleLower = role.toLowerCase();

    const fullName =
        user?.firstName || user?.lastName
            ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
            : user?.username || "Staff Member";

    const avatarFile = user?.avatar || "user.webp";

    return (
        <div className="container-header">
            <div className="container-logo">
                <div className="div-logo">
                    <div className="logo">
                        <img src="TK_Traders_Logo.svg" alt="" />
                    </div>
                </div>
                <div className="div-company-name">TK ProcurePoint</div>
            </div>

            <div className="header-right-cluster">
                {/* Tiny QZ Tray Status Indicator with 5-second hover tooltip */}
                <div
                    className="qz-header-badge-wrap"
                    onMouseEnter={handleQzMouseEnter}
                    onMouseLeave={handleQzMouseLeave}
                >
                    <button
                        type="button"
                        className={`qz-header-badge ${qzConnected
                                ? "qz-header-badge--ready"
                                : "qz-header-badge--offline"
                            }`}
                        onClick={() =>
                            navigate("/configurations/printing-config")
                        }
                    >
                        <span className="qz-status-dot" />
                        <span>
                            {qzConnected
                                ? "Printing Client Ready"
                                : "Printing Client Offline"}
                        </span>
                    </button>

                    {showQzTooltip && (
                        <div className="qz-delayed-tooltip" role="tooltip">
                            QZ Tray status
                        </div>
                    )}
                </div>

                {/* Profile Button with Role Hierarchy & Dropdown */}
                <div className="profile-dropdown-container" ref={dropdownRef}>
                    <button
                        type="button"
                        className={`profile-trigger-btn${dropdownOpen ? " open" : ""}`}
                        aria-haspopup="menu"
                        aria-expanded={dropdownOpen}
                        onClick={() => setDropdownOpen((prev) => !prev)}
                    >
                        <div
                            className={`profile-avatar-frame profile-avatar-frame--${roleLower}`}
                        >
                            <img
                                src={`/avatars/${avatarFile}`}
                                alt={fullName}
                                className="profile-avatar-img"
                                onError={(e) => {
                                    e.currentTarget.src = "/avatars/user.webp";
                                }}
                            />
                            <span
                                className={`profile-role-corner-badge profile-role-corner-badge--${roleLower}`}
                                title={role}
                            >
                                {role === "Owner" ? (
                                    <Crown size={12} strokeWidth={2.5} />
                                ) : role === "Manager" ? (
                                    <ShieldCheck size={11} strokeWidth={2.4} />
                                ) : (
                                    <UserCheck size={11} strokeWidth={2.4} />
                                )}
                            </span>
                        </div>

                        <div className="profile-text-col">
                            <span className="profile-fullname">{fullName}</span>
                            <span
                                className={`profile-role-tag profile-role-tag--${roleLower}`}
                            >
                                {role}
                            </span>
                        </div>

                        <ChevronDown size={16} className="profile-chevron" />
                    </button>

                    {dropdownOpen && (
                        <div className="profile-dropdown-menu" role="menu">
                            <button
                                type="button"
                                className="profile-dropdown-item"
                                role="menuitem"
                                onClick={() => {
                                    setDropdownOpen(false);
                                    navigate("/profile");
                                }}
                            >
                                <UserIcon size={16} />
                                <span>Profile</span>
                            </button>

                            <button
                                type="button"
                                className="profile-dropdown-item profile-dropdown-item--logout"
                                role="menuitem"
                                onClick={handleLogout}
                            >
                                <LogOut size={16} />
                                <span>Logout</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Header;
