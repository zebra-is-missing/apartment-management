import { apartmentApi } from "./api/apartmentApi";
import { residentApi } from "../residents/api/residentApi";
import { residenceDate } from "./apartmentOverview";

export async function loadApartmentDirectory() {
  const asOf = residenceDate();
  const options = { cache: "no-store" };
  const [apartmentList, people] = await Promise.all([
    apartmentApi.getAll(options),
    residentApi.getAll(options),
  ]);
  const apartments = Array.isArray(apartmentList) ? apartmentList : apartmentList.content;
  const members = people.filter((resident) => resident.apartments?.length);
  const residents = [];
  const declarations = [];

  // Bound concurrent requests when exporting a large building.
  const batchSize = 4;
  for (let index = 0; index < members.length; index += batchSize) {
    const batch = await Promise.all(members.slice(index, index + batchSize).map(async (resident) => {
      const [events, records] = await Promise.all([
        residentApi.listResidenceEvents(resident.id, options),
        residentApi.listDeclarations(resident.id, options),
      ]);
      return { resident, events, records };
    }));

    for (const { resident, events, records } of batch) {
      residents.push({ resident, events });
      declarations.push(...records);
    }
  }

  return { asOf, apartments, residents, declarations };
}
