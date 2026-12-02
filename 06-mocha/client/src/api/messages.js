import http from "./http";

export const getMessages = async (limit = 20) => {
  const res = await http.get(`/messages?limit=${limit}`);
  return res.data;
};
