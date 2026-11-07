export function formatDate(dateString: string): string {
    const date = new Date(dateString);

    const day = String(
        new Intl.DateTimeFormat("en-US", {
            day: "2-digit",
            timeZone: "Asia/Colombo",
        }).format(date),
    );

    const month = new Intl.DateTimeFormat("en-US", {
        month: "short",
        timeZone: "Asia/Colombo",
    })
        .format(date)
        .toUpperCase();

    const year = new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        timeZone: "Asia/Colombo",
    }).format(date);

    const time = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Colombo",
    }).format(date);

    return `${day} ${month} ${year} ${time}`;
}

export function formatItemCode(number: number): string {
    return String(number).padStart(4, "0");
}

export function formatPrice(value: number): string {
    return value.toFixed(2);
}

export function getSinhalaName(itemName: string): string {
    return itemName.split("|")[1]?.trim() || "";
}

export function decodeBillDate(billId: string): string {
    const datePart = billId.split("-")[0];

    const day = datePart.slice(0, 2);
    const month = Number(datePart.slice(2, 4)) - 1;
    const year = datePart.slice(4, 6);

    const monthName = [
        "JAN",
        "FEB",
        "MAR",
        "APR",
        "MAY",
        "JUN",
        "JUL",
        "AUG",
        "SEP",
        "OCT",
        "NOV",
        "DEC",
    ][month];

    return `${day} ${monthName} ${year}`;
}

export function formatPhoneNumber(phone: string): string {
    const cleanedPhone = phone.replace(/\s/g, "");

    if (!/^0\d{9}$/.test(cleanedPhone)) {
        return phone;
    }

    return `${cleanedPhone.slice(0, 3)} ${cleanedPhone.slice(3, 6)} ${cleanedPhone.slice(6)}`;
}
