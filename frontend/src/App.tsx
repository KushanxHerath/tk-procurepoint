import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import MainLayout from './Layouts/MainLayout/MainLayout';
import POB from './Pages/POB/POB';

// --- Placeholder Components ---
const DraftBills = () => <h2>Draft Bills</h2>;
const Items = () => <h2>Items Management</h2>;
const Suppliers = () => <h2>Suppliers</h2>;
const PurchaseHistory = () => <h2>Purchase History</h2>;
const NotFound = () => <h2>404 - Page Not Found</h2>;

export default function App() {
  return (
    <Router>
          <Routes>
            <Route path="/" element={<MainLayout />} >
              <Route path="/" element={<POB />} />
              <Route path="/draft-bills" element={<DraftBills />} />
              <Route path="/items" element={<Items />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/purchase-history" element={<PurchaseHistory />} />
              
              <Route path="*" element={<NotFound />} />
            </Route>  
          </Routes>

    </Router>
  );
}