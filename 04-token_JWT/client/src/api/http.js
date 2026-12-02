import axios from "axios";
import CONSTANTS from "../constants";

const { API_URL, ACCESS_TOKEN } = CONSTANTS;

const http = axios.create({ baseURL: API_URL });

export const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN);
export const removeAccessToken = () => localStorage.removeItem(ACCESS_TOKEN);

// interceptor.request: localStorage => headers: { Authorization: <token> }
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = token;
  }
  return config;
});

// interceptor.response: /login, /registration повернули token => localStorage
http.interceptors.response.use(
  (response) => {
    if (response.data.token) {
      localStorage.setItem(ACCESS_TOKEN, response.data.token);
    }
    return response;
  },
  (err) => {
    // токен прострочений або зіпсований — прибираємо
    if (err.response?.status === 401) {
      removeAccessToken();
    }
    return Promise.reject(err);
  },
);

// текст помилки з відповіді сервера: { errors: [{ status, title }] }
export const getErrorMessage = (err) =>
  err.response?.data?.errors?.[0]?.title ?? err.message;

export default http;
