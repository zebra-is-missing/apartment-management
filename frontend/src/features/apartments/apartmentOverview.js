import { residentApi } from "../residents/api/residentApi";
import { workspaceApi } from "../payment/api/workspaceApi";
import { sumMoney } from "../payment/utils/money";

const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function residenceDate() {
  return localDate.format(new Date());
}

export function occupancyOn(link, day = residenceDate()) {
  if (!link?.moveInDate) return "Chưa rõ";
  if (link.moveInDate > day) return "Sắp vào ở";
  if (link.moveOutDate && link.moveOutDate <= day) return "Đã chuyển đi";
  return "Đang cư trú";
}

export function debtSummary(fees) {
  const required = fees.filter((fee) => fee.requirement === "MANDATORY");
  return {
    outstanding: sumMoney(required.map((fee) => fee.outstandingAmount)),
    overdue: sumMoney(required.filter((fee) => fee.overdue).map((fee) => fee.outstandingAmount)),
  };
}

export async function loadOccupancy({ enabled }, options) {
  if (!enabled) return null;
  const records = await residentApi.getAll(options);
  const byApartment = new Map();
  const day = residenceDate();

  for (const resident of records) {
    for (const link of resident.apartments ?? []) {
      const id = String(link.apartmentId);
      if (!byApartment.has(id)) byApartment.set(id, new Set());
      if (occupancyOn(link, day) === "Đang cư trú") byApartment.get(id).add(resident.id);
    }
  }
  return byApartment;
}

export async function loadDebtByApartment({ enabled }, options) {
  if (!enabled) return null;
  const fees = await workspaceApi.obligations({}, options);
  const grouped = new Map();
  for (const fee of fees) {
    const key = String(fee.apartmentId);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(fee);
  }
  return new Map([...grouped].map(([id, items]) => [id, debtSummary(items)]));
}
