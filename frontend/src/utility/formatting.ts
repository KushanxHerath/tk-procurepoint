export function formatDate(dateString: string): string {
  const date = new Date(dateString);

  return date
    .toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Colombo",
    })
    .replace(",", "")
    .replace(
      /(\w{3}) (\d{2})/,
      (match, month, day) => `${month.toUpperCase()} ${day}`,
    );
}

export function formatItemCode(number: number): string {
  return String(number).padStart(4, "0");
}
