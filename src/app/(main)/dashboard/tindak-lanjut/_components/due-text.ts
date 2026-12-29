export function dueText(daysLeft: number) {
  if (daysLeft < 0) return `lewat ${-daysLeft} hari`;
  if (daysLeft === 0) return "hari ini";
  return `${daysLeft} hari lagi`;
}
