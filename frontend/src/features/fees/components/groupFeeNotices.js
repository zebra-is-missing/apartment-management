// One notice per apartment, using the entire selected billing period.
export function groupFeeNotices(rows, period, apartmentId = "") {
  if (!Array.isArray(rows)) throw new Error("Dữ liệu thông báo thu phí không hợp lệ.");
  const byApartment = new Map();
  for (const row of rows) {
    if (row.requirement !== "MANDATORY" || row.feePeriod !== period) continue;
    const key = String(row.apartmentId);
    if (apartmentId && key !== String(apartmentId)) continue;
    if (!byApartment.has(key)) {
      byApartment.set(key, { apartmentNumber: String(row.apartmentNumber ?? key), rows: [] });
    }
    byApartment.get(key).rows.push(row);
  }
  return [...byApartment.values()].sort((a, b) =>
    a.apartmentNumber.localeCompare(b.apartmentNumber, "vi", { numeric: true }));
}
