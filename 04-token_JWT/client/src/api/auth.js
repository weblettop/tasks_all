import http, { removeAccessToken } from "./http";

// token зберігає interceptor.response
export const registration = async ({ name, email, password }) => {
  const { data } = await http.post("/auth/registration", {
    name,
    email,
    password,
  });
  return data.user;
};

export const login = async ({ email, password }) => {
  const { data } = await http.post("/auth/login", { email, password });
  return data.user;
};

export const me = async () => {
  const { data } = await http.get("/auth/me");
  return data;
};

export const logout = () => removeAccessToken();
