import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import MainLayout from "./Layouts/MainLayout/MainLayout";
import POB from "./Pages/POB/POB";
import DraftBills from "./Pages/DraftBills/DraftBills";
import Items from "./Pages/Items/Items";
import Suppliers from "./Pages/Suppliers/Suppliers";
import PurchaseHistory from "./Pages/PurchaseHistory/PurchaseHistory";
import ViewBill from "./Pages/ViewBill/ViewBill";
import { useEffect } from "react";
import { useItemStore } from "./stores/itemStore";
import TestPage from "./Pages/TestPage/TestPage";
import { useSupplierStore } from "./stores/supplierStore";

// --- Placeholder Components ---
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
                    <Route path="/view-bill" element={<ViewBill />} />
                    <Route path="/view-bill/:billId" element={<ViewBill />} />
                    <Route path="/test" element={<TestPage />} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </Router>
    );
}
