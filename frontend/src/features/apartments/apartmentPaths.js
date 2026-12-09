export const apartmentPath = (id) => `/apartments/${encodeURIComponent(id)}`;

export const apartmentResidentsPath = (id) =>
  `${apartmentPath(id)}#thanh-vien`;
