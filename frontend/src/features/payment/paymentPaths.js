export function feeCollectionPath({ apartmentId, apartmentFeeId, apartmentFeeIds = [] } = {}) {
  const params = new URLSearchParams();
  if (apartmentId) params.set("apartmentId", apartmentId);
  if (apartmentFeeId) params.set("apartmentFeeId", apartmentFeeId);
  for (const id of apartmentFeeIds) params.append("apartmentFeeId", id);
  const query = params.toString();
  return query ? `/payments/fees?${query}` : "/payments/fees";
}
