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
import Suppliers from "./Pages/Suppliers/Suppliers";
import PurchaseHistory from "./Pages/PurchaseHistory/PurchaseHistory";
import ViewBill from "./Pages/ViewBill/ViewBill";
import Login from "./Pages/Login/Login";
import ToastContainer from "./Components/ToastContainer/ToastContainer";
import { useEffect } from "react";
import { useItemStore } from "./stores/itemStore";
import TestPage from "./Pages/TestPage/TestPage";
import { useSupplierStore } from "./stores/supplierStore";
import { useAuthStore } from "./stores/authStore";

// --- Placeholder Components ---
const NotFound = () => <h2>404 - Page Not Found</h2>;

function ProtectedLayout() {
    const location = useLocation();
    const token = useAuthStore((state) => state.token);
    const user = useAuthStore((state) => state.user);
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
    const syncSuppliers = useSupplierStore((state) => state.syncSuppliers);

    useEffect(() => {
        if (token && user) {
            loadItemsToStore();
            syncSuppliers();
        }
    }, [token, user, loadItemsToStore, syncSuppliers]);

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
                    <Route path="/suppliers" element={<Suppliers />} />
                    <Route
                        path="/purchase-history"
                        element={<PurchaseHistory />}
                    />
                    <Route path="/view-bill" element={<ViewBill />} />
                    <Route path="/view-bill/:billId" element={<ViewBill />} />
                    <Route path="/test" element={<TestPage />} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </Router>
    );
}
