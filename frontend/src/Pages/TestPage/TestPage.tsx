
import "./TestPage.css";


import { printTestReceipt } from
    "../../services/qzPrinter";

const handlePrint = async () => {
    try {
        await printTestReceipt();
        alert("Print request sent!");
    } catch (error) {
        console.error(error);
        alert("Printing failed. Check QZ Tray.");
    }
};



function TestPage() {
    // 3. Pass value + onChange. That's the whole API.
    return <button onClick={handlePrint}>
        Test Receipt
    </button>
        ;
}

export default TestPage;
