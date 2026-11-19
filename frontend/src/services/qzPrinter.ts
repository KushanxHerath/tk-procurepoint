
import * as qz from "qz-tray";

const PRINTER_NAME = "Xprinter XP-80";

export const connectPrinter = async (): Promise<void> => {
    if (!qz.websocket.isActive()) {
        await qz.websocket.connect();
    }
};

export const getPrinters = async (): Promise<string[]> => {
    await connectPrinter();
    return await qz.printers.find();
};

export const printTestReceipt = async (): Promise<void> => {
    await connectPrinter();

    const printer = await qz.printers.find(PRINTER_NAME);

    if (!printer) {
        throw new Error("Xprinter XP-80T not found");
    }

    const config = qz.configs.create(printer);

    const data = [
        "\x1B\x40",              // Initialize printer
        "\x1B\x61\x01",          // Center alignment
        "\x1B\x45\x01",          // Bold ON
        "PROCUREPOINT\n",
        "\x1B\x45\x00",          // Bold OFF
        "Receipt Printing Test\n",
        "--------------------------------\n",
        "\x1B\x61\x00",          // Left alignment
        "Printer: Xprinter XP-80T\n",
        "Connection: USB\n",
        "Paper: 80mm\n",
        "Status: Working\n",
        "\n\n\n",
        "\x1D\x56\x00"           // Full cut
    ];

    await qz.print(config, data);
};
