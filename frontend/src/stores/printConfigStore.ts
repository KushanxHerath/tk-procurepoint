import { create } from "zustand";
import { useAuthStore } from "./authStore";
import {
    connectToQzTray,
    getQzDefaultPrinter,
    getQzPrinters,
    getQzVersion,
    isQzConnected,
    onQzConnectionChange,
    printHtmlViaBrowserDialog,
    printHtmlViaQzTray,
} from "../services/qzService";
import {
    DEFAULT_INVOICE_FORMAT_ID,
    getInvoiceFormatById,
    type PrintableInvoiceData,
    type RenderInvoiceOptions,
} from "../printing/invoiceFormats";

const STORAGE_PRINTER_KEY = "tk_selected_printer";
const STORAGE_FORMAT_KEY = "tk_selected_invoice_format";

interface PrintConfigState {
    qzConnected: boolean;
    qzChecking: boolean;
    qzVersion: string | null;
    printers: string[];
    selectedPrinter: string;
    selectedFormatId: string;

    checkQzConnection: () => Promise<boolean>;
    refreshPrinters: () => Promise<string[]>;
    setSelectedPrinter: (printer: string) => void;
    setSelectedFormatId: (formatId: string) => void;
    printInvoice: (
        bill: PrintableInvoiceData,
        options?: RenderInvoiceOptions,
    ) => Promise<{ method: "qz" | "dialog" }>;
}

export const usePrintConfigStore = create<PrintConfigState>((set, get) => {
    onQzConnectionChange((connected) => {
        set({ qzConnected: connected });
    });

    return {
        qzConnected: isQzConnected(),
        qzChecking: false,
        qzVersion: null,
        printers: [],
        selectedPrinter: localStorage.getItem(STORAGE_PRINTER_KEY) || "",
        selectedFormatId:
            localStorage.getItem(STORAGE_FORMAT_KEY) ||
            DEFAULT_INVOICE_FORMAT_ID,

        checkQzConnection: async () => {
            set({ qzChecking: true });
            try {
                const connected = await connectToQzTray();
                if (connected) {
                    let version: string | null = null;
                    try {
                        version = await getQzVersion();
                    } catch {
                        version = "2.3.0";
                    }
                    set({
                        qzConnected: true,
                        qzChecking: false,
                        qzVersion: version,
                    });
                    await get().refreshPrinters();
                    return true;
                }
                set({
                    qzConnected: false,
                    qzChecking: false,
                    qzVersion: null,
                });
                return false;
            } catch {
                set({
                    qzConnected: false,
                    qzChecking: false,
                    qzVersion: null,
                });
                return false;
            }
        },

        refreshPrinters: async () => {
            try {
                const list = await getQzPrinters();
                let currentSelected = get().selectedPrinter;
                if (!currentSelected) {
                    try {
                        const def = await getQzDefaultPrinter();
                        if (def) {
                            currentSelected = def;
                            localStorage.setItem(STORAGE_PRINTER_KEY, def);
                        } else if (list.length > 0) {
                            currentSelected = list[0];
                            localStorage.setItem(STORAGE_PRINTER_KEY, list[0]);
                        }
                    } catch {
                        if (list.length > 0) {
                            currentSelected = list[0];
                        }
                    }
                }
                set({
                    printers: list,
                    selectedPrinter: currentSelected,
                });
                return list;
            } catch {
                return [];
            }
        },

        setSelectedPrinter: (printer) => {
            localStorage.setItem(STORAGE_PRINTER_KEY, printer);
            set({ selectedPrinter: printer });
        },

        setSelectedFormatId: (formatId) => {
            localStorage.setItem(STORAGE_FORMAT_KEY, formatId);
            set({ selectedFormatId: formatId });
        },

        printInvoice: async (bill, options = {}) => {
            const { selectedFormatId, selectedPrinter } = get();
            const format = getInvoiceFormatById(selectedFormatId);
            const authUser = useAuthStore.getState().user;
            const loggedInName = authUser
                ? [authUser.firstName, authUser.lastName]
                      .filter(Boolean)
                      .join(" ")
                      .trim() || authUser.username
                : undefined;
            const enrichedBill: PrintableInvoiceData = {
                ...bill,
                cashierName: bill.cashierName || loggedInName || undefined,
            };
            const isOriginal = !options.isCopy;
            const cleanBillId = String(bill.billId || "invoice").trim();
            const pdfBaseName = `${cleanBillId}-${isOriginal ? "original" : "duplicate"}`;
            const pdfFileName = `${pdfBaseName}.pdf`;
            const naming = { pdfBaseName, pdfFileName };

            const html = format.renderHtml(enrichedBill, options);

            try {
                await printHtmlViaQzTray(html, selectedPrinter, naming);
                return { method: "qz" };
            } catch (err) {
                console.warn(
                    "Direct QZ Tray print failed; falling back to browser print dialog:",
                    err,
                );
                printHtmlViaBrowserDialog(html, naming);
                return { method: "dialog" };
            }
        },
    };
});
