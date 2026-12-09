import axios from "axios";

const API_URL = "/api/apartment-fees";

export const getAllApartmentFees = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

export const getApartmentFeeById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

export const getFeesByApartmentId = async (apartmentId) => {
  const response = await axios.get(
    `${API_URL}/apartment/${apartmentId}`
  );
  return response.data;
};

export const getFeesByPaymentStatus = async (status) => {
  const response = await axios.get(
    `${API_URL}/status/${status}`
  );
  return response.data;
};

export const createApartmentFee = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

export const updateApartmentFee = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

export const deleteApartmentFee = async (id) => {
  await axios.delete(`${API_URL}/${id}`);
};

export const getFeeApartments = async () => (await axios.get(`${API_URL}/apartments`)).data;
