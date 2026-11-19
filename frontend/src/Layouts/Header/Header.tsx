import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import "./Header.css";

function Header() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);

    const LogoSection = () => (
        <div className="container-logo">
            <div className="div-logo">
                <div className="logo"></div>
            </div>
            <div className="div-company-name">TK ProcurePoint</div>
        </div>
    );

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="container-header">
            <LogoSection />
            <div className="container-profile">
                <div className="div-pfp">
                    <div className="pfp"></div>
                </div>
                <div className="div-username">
                    <div className="username">
                        {user?.username || "Staff Member"}
                    </div>
                    <div className="role">{user?.role || "Cashier"}</div>
                </div>
                {user && (
                    <button
                        type="button"
                        className="btn bo btn-logout"
                        title="Sign out"
                        onClick={handleLogout}
                    >
                        <LogOut size={15} />
                        <span>Logout</span>
                    </button>
                )}
            </div>
        </div>
    );
}

export default Header;