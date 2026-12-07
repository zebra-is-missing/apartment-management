export const ROLES = {
  ADMIN: "ADMIN",
  COLLECTOR: "COLLECTOR",
};

export const ROLE_OPTIONS = [
  {
    id: ROLES.COLLECTOR,
    label: "Người đi thu tiền",
    shortLabel: "Người thu tiền",
    description:
      "Thu tiền hộ dân, xem thông tin căn hộ, khoản phí, lịch sử & báo cáo (không sửa dữ liệu).",
  },
  {
    id: ROLES.ADMIN,
    label: "Ban quản trị",
    shortLabel: "Ban quản trị",
    description:
      "Toàn quyền quản lý căn hộ, loại phí, khoản thu, thu tiền, báo cáo và cài đặt hệ thống.",
  },
];

export function normalizeRole(role) {
  const upper = String(role || "").trim().toUpperCase();
  if (upper === ROLES.ADMIN || upper === "MANAGER") {
    return ROLES.ADMIN;
  }
  return ROLES.COLLECTOR;
}

export function isAdminRole(role) {
  return normalizeRole(role) === ROLES.ADMIN;
}

export function getRoleLabel(role) {
  return isAdminRole(role) ? "Ban quản trị" : "Người thu tiền";
}
