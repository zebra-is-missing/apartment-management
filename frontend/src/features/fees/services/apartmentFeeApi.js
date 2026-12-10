import axiosClient from "../../../api/axiosClient";

const API_URL = "/apartment-fees";

export const getAllApartmentFees = async (options) => axiosClient.get(API_URL, options);

export const getApartmentFeeById = async (id) =>
  axiosClient.get(`${API_URL}/${id}`);

export const getFeesByApartmentId = async (apartmentId, options) =>
  axiosClient.get(`${API_URL}/apartment/${apartmentId}`, options);

export const getFeesByPaymentStatus = async (status) =>
  axiosClient.get(`${API_URL}/status/${status}`);

export const createApartmentFee = async (data) =>
  axiosClient.post(API_URL, data);

export const updateApartmentFee = async (id, data) =>
  axiosClient.put(`${API_URL}/${id}`, data);

export const deleteApartmentFee = async (id) =>
  axiosClient.delete(`${API_URL}/${id}`);

export const getFeeApartments = async (options) =>
  axiosClient.get(`${API_URL}/apartments`, options);
export const getFeesByFeeId = async (feeId, options) =>
    axiosClient.get(`${API_URL}/fee/${feeId}`, options);

export const bulkUpdateUtilityFees = async (data) =>
    axiosClient.put(`${API_URL}/bulk`, data, {
        timeout: 30000,
    });