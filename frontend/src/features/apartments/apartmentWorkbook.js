import { occupancyOn } from "./apartmentOverview";

const collator = new Intl.Collator("vi", { numeric: true });
const eventLabels = {
  BIRTH: "Sinh",
  DEATH: "Mất",
  MOVE_IN: "Chuyển đến",
  MOVE_OUT: "Chuyển đi",
  HOUSEHOLD_SPLIT: "Tách hộ",
};
const declarationLabels = {
  TEMPORARY_RESIDENCE: "Tạm trú",
  TEMPORARY_ABSENCE: "Tạm vắng",
};

export function apartmentWorkbook({ asOf, apartments, residents, declarations }, { from, to } = {}) {
  const snapshotDate = to || asOf;
  const dateInRange = (date) => !from || (date >= from && date <= to);
  const occupancy = new Map();
  const people = new Map(residents.map(({ resident }) => [resident.id, resident]));
  const members = residents.flatMap(({ resident, events }) => {
    const deathDate = events.find(({ type }) => type === "DEATH")?.date;
    return resident.apartments.filter((link) =>
      !from || (link.moveInDate <= to && (!link.moveOutDate || link.moveOutDate > from)),
    ).map((link) => {
      const stayStatus = occupancyOn(link, snapshotDate);
      const endedByDeath = deathDate && deathDate <= snapshotDate
        && (link.moveOutDate === deathDate || stayStatus === "Đang cư trú");
      const status = endedByDeath ? "Đã mất" : stayStatus;
      if (status === "Đang cư trú") {
        if (!occupancy.has(link.apartmentId)) {
          occupancy.set(link.apartmentId, { residents: new Set(), heads: new Map() });
        }
        const household = occupancy.get(link.apartmentId);
        household.residents.add(resident.id);
        if (link.isHeadOfHousehold) household.heads.set(resident.id, resident.fullName);
      }
      return { ...resident, ...link, status };
    });
  }).sort((a, b) => collator.compare(a.apartmentNumber, b.apartmentNumber)
    || collator.compare(a.fullName, b.fullName) || b.moveInDate.localeCompare(a.moveInDate));

  const history = residents.flatMap(({ resident, events }) =>
    events.filter((event) => dateInRange(event.date)).map((event) => ({
      ...event,
      residentId: resident.id,
      fullName: resident.fullName,
      eventType: eventLabels[event.type] ?? event.type,
    })),
  ).sort((a, b) => b.date.localeCompare(a.date) || collator.compare(a.fullName, b.fullName));

  const residenceDeclarations = declarations.filter((declaration) =>
    !from || (declaration.startDate <= to && (!declaration.endDate || declaration.endDate >= from)),
  ).map((declaration) => {
    const resident = people.get(declaration.residentId);
    const apartment = resident.apartments.find((link) =>
      occupancyOn(link, declaration.startDate) === "Đang cư trú");
    return {
      ...declaration,
      fullName: resident.fullName,
      apartmentNumber: apartment?.apartmentNumber,
      declarationType: declarationLabels[declaration.type] ?? declaration.type,
    };
  }).sort((a, b) => b.startDate.localeCompare(a.startDate) || collator.compare(a.fullName, b.fullName));

  const subtitle = from ? `BlueMoon · Từ ${from} đến ${to}` : `BlueMoon · Dữ liệu ngày ${asOf}`;
  return { sheets: [
    {
      name: "Căn hộ", title: "DANH SÁCH CĂN HỘ",
      subtitle: from ? `BlueMoon · Nhân khẩu tại ${to} · Thông tin căn hộ tại ${asOf}` : subtitle,
      columns: [
        { key: "apartmentNumber", label: "Số căn hộ", width: 16 },
        { key: "floor", label: "Tầng", width: 10 },
        { key: "area", label: "Diện tích (m²)", width: 18 },
        { key: "apartmentType", label: "Loại căn hộ", width: 26 },
        { key: "motorbikeCount", label: "Xe máy đăng ký", width: 20 },
        { key: "carCount", label: "Ô tô đăng ký", width: 18 },
        { key: "residentCount", label: "Số người đang cư trú", width: 26 },
        { key: "heads", label: "Chủ hộ đang cư trú", width: 36, wrap: true },
      ],
      rows: [...apartments].sort((a, b) => a.floor - b.floor || collator.compare(a.apartmentNumber, b.apartmentNumber))
        .map((apartment) => {
          const household = occupancy.get(apartment.id);
          return {
            ...apartment,
            residentCount: household?.residents.size ?? 0,
            heads: household ? [...household.heads.values()].join(", ") : "",
          };
        }),
    },
    {
      name: "Nhân khẩu", title: "NHÂN KHẨU THEO CĂN HỘ", subtitle,
      columns: [
        { key: "apartmentNumber", label: "Số căn hộ", width: 16 },
        { key: "id", label: "Mã cư dân", width: 14 },
        { key: "fullName", label: "Họ và tên", width: 34 },
        { key: "dateOfBirth", label: "Ngày sinh", width: 16 },
        { key: "gender", label: "Giới tính", width: 14 },
        { key: "idCardNumber", label: "Số định danh", width: 23 },
        { key: "phoneNumber", label: "Số điện thoại", width: 19 },
        { key: "relationship", label: "Quan hệ với chủ hộ", width: 25 },
        { key: "moveInDate", label: "Ngày vào ở", width: 16 },
        { key: "moveOutDate", label: "Ngày rời đi", width: 16 },
        { key: "status", label: "Trạng thái đợt cư trú", width: 26 },
      ],
      rows: members.map((member) => ({
        ...member,
        relationship: member.isHeadOfHousehold ? "Chủ hộ" : member.relationshipToHead,
      })),
    },
    {
      name: "Biến động", title: "BIẾN ĐỘNG NHÂN KHẨU", subtitle,
      columns: [
        { key: "residentId", label: "Mã cư dân", width: 14 },
        { key: "fullName", label: "Họ và tên", width: 34 },
        { key: "apartmentNumber", label: "Số căn hộ", width: 16 },
        { key: "eventType", label: "Loại biến động", width: 22 },
        { key: "date", label: "Ngày biến động", width: 20 },
      ],
      rows: history,
    },
    {
      name: "Tạm trú và tạm vắng", title: "KHAI BÁO TẠM TRÚ VÀ TẠM VẮNG", subtitle,
      columns: [
        { key: "residentId", label: "Mã cư dân", width: 14 },
        { key: "fullName", label: "Họ và tên", width: 34 },
        { key: "apartmentNumber", label: "Căn hộ khi bắt đầu", width: 25 },
        { key: "declarationType", label: "Loại khai báo", width: 18 },
        { key: "startDate", label: "Từ ngày", width: 16 },
        { key: "endDate", label: "Đến ngày", width: 16 },
        { key: "reason", label: "Lý do", width: 45, wrap: true },
        { key: "destinationAddress", label: "Địa chỉ nơi đến", width: 50, wrap: true },
        { key: "permanentAddress", label: "Địa chỉ thường trú", width: 50, wrap: true },
      ],
      rows: residenceDeclarations,
    },
  ] };
}
