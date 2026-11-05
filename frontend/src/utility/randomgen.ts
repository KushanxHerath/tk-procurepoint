export const generateInvoiceId = (): string => {
    const date = new Date();

    const datePart = [
        String(date.getDate()).padStart(2, "0"),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getFullYear()).slice(-2),
    ].join("");

    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    let randomCode = "";

    for (let i = 0; i < 5; i++) {
        randomCode += characters.charAt(
            Math.floor(Math.random() * characters.length),
        );
    }

    return `${datePart}-${randomCode}`;
};
