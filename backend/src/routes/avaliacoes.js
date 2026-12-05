import { Router } from "express";
import prisma from "../db.js";
import { autenticar } from "../middleware/auth.js";
import { lerId, dividiramMesa } from "../helpers.js";
const router = Router();
// Avaliar outro usuário (nota de 1 a 5)
// Regra: só quem já dividiu uma mesa com a pessoa pode avaliá-la
router.post("/avaliacoes", autenticar, async (req, res) => {
  const alvoId = Number(req.body.alvoId);
  const nota = Number(req.body.nota);
  const comentario = req.body.comentario || "";
  if (!Number.isInteger(alvoId)) {
    return res.status(400).json({ erro: "Informe o alvoId" });
  }
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    return res.status(400).json({ erro: "A nota deve ser de 1 a 5" });
  }
  if (alvoId === req.usuarioId) {
    return res.status(400).json({ erro: "Você não pode se avaliar" });
  }
  const alvo = await prisma.usuario.findUnique({ where: { id: alvoId } });
  if (!alvo) return res.status(404).json({ erro: "Usuário não encontrado" });
  if (!(await dividiramMesa(req.usuarioId, alvoId))) {
    return res
      .status(403)
      .json({ erro: "Você só pode avaliar quem já jogou na mesma mesa que você" });
  }
  // Uma avaliação por par (autor, alvo): se já existe, atualiza
  const avaliacao = await prisma.avaliacao.upsert({
    where: { autorId_alvoId: { autorId: req.usuarioId, alvoId } },
    update: { nota, comentario },
    create: { autorId: req.usuarioId, alvoId, nota, comentario },
  });
  res.status(201).json(avaliacao);
});
// Perfil de avaliações: média, lista e se eu posso avaliar essa pessoa
router.get("/usuarios/:id/avaliacoes", autenticar, async (req, res) => {
  const alvoId = lerId(req.params.id);
  if (!alvoId) return res.status(400).json({ erro: "Id inválido" });
  const usuario = await prisma.usuario.findUnique({
    where: { id: alvoId },
    select: { id: true, nome: true },
  });
  if (!usuario) return res.status(404).json({ erro: "Usuário não encontrado" });
  const resumo = await prisma.avaliacao.aggregate({
    where: { alvoId },
    _avg: { nota: true },
    _count: { _all: true },
  });
  const avaliacoes = await prisma.avaliacao.findMany({
    where: { alvoId },
    include: { autor: { select: { id: true, nome: true } } },
    orderBy: { id: "desc" },
  });
  const eu = req.usuarioId;
  const podeAvaliar = alvoId !== eu && (await dividiramMesa(eu, alvoId));
  const minha = avaliacoes.find((a) => a.autorId === eu) || null;
  res.json({
    usuario,
    media: resumo._avg.nota === null ? null : Number(resumo._avg.nota.toFixed(1)),
    total: resumo._count._all,
    avaliacoes,
    podeAvaliar,
    minhaAvaliacao: minha ? { nota: minha.nota, comentario: minha.comentario } : null,
  });
});
export default router;