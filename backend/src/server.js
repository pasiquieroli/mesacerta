import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import mesasRoutes from "./routes/mesas.js";
import agendaRoutes from "./routes/agenda.js";
import personagensRoutes from "./routes/personagens.js";
import sessoesRoutes from "./routes/sessoes.js";
import avaliacoesRoutes from "./routes/avaliacoes.js";
const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.get("/saude", (req, res) => res.json({ ok: true }));
app.use("/auth", authRoutes);
app.use("/mesas", mesasRoutes);
app.use("/me", agendaRoutes);
app.use(personagensRoutes);
app.use(sessoesRoutes);
app.use(avaliacoesRoutes);
// Captura erros inesperados para o servidor não cair
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: "Erro interno do servidor" });
});
const PORTA = 3000;
app.listen(PORTA, () => {
  console.log(`API rodando em http://localhost:${PORTA}`);
});