import axiosClient from "../../../api/axiosClient";

const API_URL = "/apartment-fees";

export const getAllApartmentFees = async () => axiosClient.get(API_URL);

export const getApartmentFeeById = async (id) =>
  axiosClient.get(`${API_URL}/${id}`);

export const getFeesByApartmentId = async (apartmentId) =>
  axiosClient.get(`${API_URL}/apartment/${apartmentId}`);

export const getFeesByPaymentStatus = async (status) =>
  axiosClient.get(`${API_URL}/status/${status}`);

export const createApartmentFee = async (data) =>
  axiosClient.post(API_URL, data);

export const updateApartmentFee = async (id, data) =>
  axiosClient.put(`${API_URL}/${id}`, data);

export const deleteApartmentFee = async (id) =>
  axiosClient.delete(`${API_URL}/${id}`);
