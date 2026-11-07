interface BillRow {
    key: string;
    rowNo: number;
    itemId: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
}

export interface Bill {
    billId: string;
    billRows: BillRow[];
    supplierId: string;
    isDraft: boolean;
}
