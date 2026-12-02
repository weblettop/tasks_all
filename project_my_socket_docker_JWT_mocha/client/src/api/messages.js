import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:5000/api" });

export const getMessages = async (limit = 20) => {
  const res = await api.get(`/messages?limit=${limit}`);
  return res.data;
};
