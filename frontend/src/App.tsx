import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import MainLayout from "./Layouts/MainLayout/MainLayout";
import POB from "./Pages/POB/POB";
import DraftBills from "./Pages/DraftBills/DraftBills";
import Items from "./Pages/Items/Items";
import Suppliers from "./Pages/Suppliers/Suppliers";
import { useEffect } from "react";
import { useItemStore } from "./stores/itemStore";
import { loginUser } from "./services/authService";
import { getAllItems } from "./services/itemService";
import TestPage from "./Pages/TestPage/TestPage";
import { useSupplierStore } from "./stores/supplierStore";

// --- Placeholder Components ---
const PurchaseHistory = () => <h2>Purchase History</h2>;
const NotFound = () => <h2>404 - Page Not Found</h2>;

export default function App() {
    const loadItemsToStore = useItemStore((state) => state.loadItemsToStore);
    const syncSuppliers = useSupplierStore((state) => state.syncSuppliers);

    useEffect(() => {
        loadItemsToStore(); //
        syncSuppliers();
    }, []);

    return (
        <Router>
            <Routes>
                <Route path="/" element={<MainLayout />}>
                    <Route path="/" element={<POB />} />
                    <Route path="/draft-bills" element={<DraftBills />} />
                    <Route path="/items" element={<Items />} />
                    <Route path="/suppliers" element={<Suppliers />} />
                    <Route
                        path="/purchase-history"
                        element={<PurchaseHistory />}
                    />
                    <Route path="/test" element={<TestPage />} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </Router>
    );
}
