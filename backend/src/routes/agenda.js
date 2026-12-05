import { Router } from "express";
import prisma from "../db.js";
import { autenticar } from "../middleware/auth.js";
const router = Router();
router.use(autenticar);
// Todas as mesas em que o usuário joga ou mestra, em ordem de data
router.get("/agenda", async (req, res) => {
  const mesas = await prisma.mesa.findMany({
    where: {
      OR: [
        { mestreId: req.usuarioId },
        { inscricoes: { some: { usuarioId: req.usuarioId, status: "confirmada" } } },
      ],
    },
    include: { mestre: { select: { id: true, nome: true } } },
    orderBy: { dataHora: "asc" },
  });
  res.json(
    mesas.map((m) => ({ ...m, papel: m.mestreId === req.usuarioId ? "mestre" : "jogador" }))
  );
});
export default router;