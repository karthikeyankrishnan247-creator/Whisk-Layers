import axios from "axios";
// Default to backend port 5001 in development (server used 5001 in this workspace).
const API = axios.create({ baseURL: process.env.REACT_APP_API || "http://localhost:5001/api" });
API.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export default API;
