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
