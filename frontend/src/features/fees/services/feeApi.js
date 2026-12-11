import axiosClient from "../../../api/axiosClient";

const API_URL = "/fees";

export const getAllFees = async (options) => axiosClient.get(API_URL, options);

export const getFeeById = async (id) => axiosClient.get(`${API_URL}/${id}`);

export const createFee = async (feeData) => axiosClient.post(API_URL, feeData);

export const updateFee = async (id, feeData) =>
  axiosClient.put(`${API_URL}/${id}`, feeData);

export const deleteFee = async (id) => axiosClient.delete(`${API_URL}/${id}`);

export const closeFee = async (id) => axiosClient.patch(`${API_URL}/${id}/close`);

export const extendFund = (id, openUntil) => axiosClient.patch(`${API_URL}/${id}/extend`, { openUntil });
