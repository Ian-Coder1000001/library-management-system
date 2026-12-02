// A pure function: the same two dates always give the same fine.
// Every started day late counts as a full day.
export function calculateFine(dueDate: Date, returnDate: Date, ratePerDay = 10): number {
  const daysLate = Math.max(
    0,
    Math.ceil((returnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)),
  );
  return daysLate * ratePerDay;
}