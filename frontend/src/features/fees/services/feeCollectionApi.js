import axios from "axios";
const API = "/api/fee-collections";
export const getCollectionApartments = async () => (await axios.get(`${API}/apartments`)).data;
export const getCollections = async () => (await axios.get(API)).data;
export const createCollection = async (data) => (await axios.post(API, data)).data;
export const collectFee = async (id) => (await axios.post(`${API}/${id}/collect`)).data;

export function collectionError(err) {
  const status = err.response?.status;
  const message = err.response?.data?.message;
  if (message && message !== "No message available") return message;
  if (status === 409) return "Khoản thu đã tồn tại hoặc không thể thực hiện.";
  if (status === 400) return "Dữ liệu không hợp lệ.";
  if (status === 404) return "Không tìm thấy dữ liệu.";
  return "Không thể kết nối hoặc xử lý yêu cầu. Kiểm tra backend.";
}
