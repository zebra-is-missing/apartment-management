import axios from "axios";

const API_URL = "/api/fees";

export const getAllFees = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

export const getFeeById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

export const createFee = async (feeData) => {
  const response = await axios.post(API_URL, feeData);
  return response.data;
};

export const updateFee = async (id, feeData) => {
  const response = await axios.put(`${API_URL}/${id}`, feeData);
  return response.data;
};

export const deleteFee = async (id) => {
  await axios.delete(`${API_URL}/${id}`);
};

export const closeFee = async id => { await axios.patch(`${API_URL}/${id}/close`); };
