import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Printer, Shield } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import "./ConfigurationsLayout.css";

function ConfigurationsLayout() {
    const location = useLocation();
    const userRole = useAuthStore((state) => state.user?.role) ?? "Cashier";
    const isOwner = userRole === "Owner";

    const isManageAdminsActive =
        location.pathname.includes("/manage-admins") ||
        location.pathname.includes("/manage-staff");

    return (
        <div className="config-layout">
            <div
                className="config-subnav"
                role="tablist"
                aria-label="Configuration Sections"
            >
                <NavLink
                    to="/configurations/printing-config"
                    className={({ isActive }) =>
                        `config-subnav-link${isActive ? " active" : ""}`
                    }
                >
                    <Printer size={16} />
                    <span>Printing Configuration</span>
                </NavLink>

                {isOwner && (
                    <NavLink
                        to="/configurations/manage-admins"
                        className={({ isActive }) =>
                            `config-subnav-link${
                                isActive || isManageAdminsActive
                                    ? " active"
                                    : ""
                            }`
                        }
                    >
                        <Shield size={16} />
                        <span>Manage Admins</span>
                    </NavLink>
                )}
            </div>

            <div className="config-subnav-outlet">
                <Outlet />
            </div>
        </div>
    );
}

export default ConfigurationsLayout;
