import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
    useLocation,
} from "react-router-dom";
import MainLayout from "./Layouts/MainLayout/MainLayout";
import POB from "./Pages/POB/POB";
import DraftBills from "./Pages/DraftBills/DraftBills";
import Items from "./Pages/Items/Items";
import EditMultiplePrices from "./Pages/EditMultiplePrices/EditMultiplePrices";
import Suppliers from "./Pages/Suppliers/Suppliers";
import CreditPurchases from "./Pages/CreditPurchases/CreditPurchases";
import PurchaseHistory from "./Pages/PurchaseHistory/PurchaseHistory";
import Reports from "./Pages/Reports/Reports";
import ViewBill from "./Pages/ViewBill/ViewBill";
import Login from "./Pages/Login/Login";
import Profile from "./Pages/Profile/Profile";
import ConfigurationsLayout from "./Pages/Configurations/ConfigurationsLayout";
import PrintingConfig from "./Pages/Configurations/PrintingConfig/PrintingConfig";
import ManageAdmins from "./Pages/Configurations/ManageAdmins/ManageAdmins";
import CreditItemsConfig from "./Pages/Configurations/CreditItemsConfig/CreditItemsConfig";
import RolePermissionsConfig from "./Pages/Configurations/RolePermissionsConfig/RolePermissionsConfig";
import Documentation from "./Pages/Configurations/Documentation/Documentation";
import ToastContainer from "./Components/ToastContainer/ToastContainer";
import { useEffect } from "react";
import { useItemStore } from "./stores/itemStore";
import TestPage from "./Pages/TestPage/TestPage";
import { useSupplierStore } from "./stores/supplierStore";
import { useAuthStore } from "./stores/authStore";
import { usePermissionStore } from "./stores/permissionStore";

// --- Placeholder Components ---
const NotFound = () => <h2>404 - Page Not Found</h2>;

function ProtectedLayout() {
    const location = useLocation();
    const token = useAuthStore((state) => state.token);
    const user = useAuthStore((state) => state.user);
    const ensureDailySessionValid = useAuthStore(
        (state) => state.ensureDailySessionValid,
    );
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
    const syncSuppliers = useSupplierStore((state) => state.syncSuppliers);
    const loadPermissions = usePermissionStore(
        (state) => state.loadPermissions,
    );
    const syncRoleFallback = usePermissionStore(
        (state) => state.syncRoleFallback,
    );

    useEffect(() => {
        if (token && user) {
            if (!ensureDailySessionValid()) {
                return;
            }
            syncRoleFallback(user.role);
            loadItemsToStore();
            syncSuppliers();
            loadPermissions(true);

            // Live sync role permissions and enforce single-day session validity
            const handleFocus = () => {
                if (ensureDailySessionValid()) {
                    loadPermissions(true);
                }
            };
            const intervalId = window.setInterval(() => {
                ensureDailySessionValid();
            }, 30_000);
            window.addEventListener("focus", handleFocus);
            return () => {
                window.removeEventListener("focus", handleFocus);
                window.clearInterval(intervalId);
            };
        }
    }, [
        token,
        user,
        ensureDailySessionValid,
        loadItemsToStore,
        syncSuppliers,
        loadPermissions,
        syncRoleFallback,
    ]);

    if (!token || !user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname + location.search }}
            />
        );
    }

    return <MainLayout />;
}

export default function App() {
    return (
        <Router>
            <ToastContainer />
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<ProtectedLayout />}>
                    <Route path="/" element={<POB />} />
                    <Route path="/draft-bills" element={<DraftBills />} />
                    <Route path="/items" element={<Items />} />
                    <Route
                        path="/items/edit-multiple/default-uprice"
                        element={<EditMultiplePrices />}
                    />
                    <Route path="/suppliers" element={<Suppliers />} />
                    <Route
                        path="/credit-purchases"
                        element={<CreditPurchases />}
                    />
                    <Route
                        path="/purchase-history"
                        element={<PurchaseHistory />}
                    />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route
                        path="/configurations"
                        element={<ConfigurationsLayout />}
                    >
                        <Route
                            index
                            element={
                                <Navigate
                                    to="/configurations/printing-config"
                                    replace
                                />
                            }
                        />
                        <Route
                            path="printing-config"
                            element={<PrintingConfig />}
                        />
                        <Route
                            path="documentation"
                            element={<Documentation />}
                        />
                        <Route
                            path="credit-items"
                            element={<CreditItemsConfig />}
                        />
                        <Route
                            path="role-permissions"
                            element={<RolePermissionsConfig />}
                        />
                        <Route
                            path="manage-admins"
                            element={<ManageAdmins />}
                        />
                        <Route
                            path="manage-staff"
                            element={<ManageAdmins />}
                        />
                    </Route>
                    <Route path="/view-bill" element={<ViewBill />} />
                    <Route path="/view-bill/:billId" element={<ViewBill />} />
                    <Route path="/test" element={<TestPage />} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </Router>
    );
}
