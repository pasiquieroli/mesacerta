import axios from "axios";
import { adaptadorMock, rotaSimulada } from "./mock.js";

// Mude para false quando o backend do Nicolas estiver pronto
const USAR_MOCK = false;

const api = axios.create({ baseURL: "http://localhost:3000" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Login e /auth/me continuam usando o backend real
  if (USAR_MOCK && rotaSimulada(config.url)) {
    config.adapter = adaptadorMock;
  }
  return config;
});


// Se o servidor disser que o login não vale mais, volta para a tela de login
api.interceptors.response.use(
 (resposta) => resposta,
 (erro) => {
 const url = erro.config?.url || "";
 const ehLogin = url.startsWith("/auth/login") || url.startsWith("/auth/register");
 if (erro.response?.status === 401 && !ehLogin) {
 localStorage.removeItem("token");
 if (window.location.pathname !== "/login") window.location.href = "/login";
 }
 return Promise.reject(erro);
 }
);

export default api;