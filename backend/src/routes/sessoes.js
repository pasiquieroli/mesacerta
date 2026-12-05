import { Router } from "express";
import prisma from "../db.js";
import { autenticar } from "../middleware/auth.js";
import { lerId, ehParticipante } from "../helpers.js";
const router = Router();
const incluirPresencas = {
  presencas: {
    include: { usuario: { select: { id: true, nome: true } } },
    orderBy: { id: "asc" },
  },
};
// Deixa a presença no formato { usuarioId, nome, presente }
function formatarPresenca(p) {
  return { usuarioId: p.usuarioId, nome: p.usuario.nome, presente: p.presente };
}
function formatarSessao(s) {
  return { ...s, presencas: s.presencas.map(formatarPresenca) };
}
// Listar sessões de uma mesa (participantes)
router.get("/mesas/:id/sessoes", autenticar, async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  if (!(await ehParticipante(mesa, req.usuarioId))) {
    return res.status(403).json({ erro: "Só participantes da mesa veem as sessões" });
  }
  const sessoes = await prisma.sessao.findMany({
    where: { mesaId },
    include: incluirPresencas,
    orderBy: { data: "asc" },
  });
  res.json(sessoes.map(formatarSessao));
});
// Registrar uma sessão (só o mestre)
router.post("/mesas/:id/sessoes", autenticar, async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  if (mesa.mestreId !== req.usuarioId) {
    return res.status(403).json({ erro: "Só o mestre registra sessões" });
  }
  const data = new Date(req.body.data);
  if (isNaN(data)) return res.status(400).json({ erro: "Data inválida" });

    const sessao = await prisma.sessao.create({
    data: { mesaId, data, resumo: req.body.resumo || "" },
    include: incluirPresencas,
  });
  res.status(201).json(formatarSessao(sessao));
});
// Excluir uma sessão (só o mestre)
router.delete("/sessoes/:id", autenticar, async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const sessao = await prisma.sessao.findUnique({
    where: { id },
    include: { mesa: true },
  });
  if (!sessao) return res.status(404).json({ erro: "Sessão não encontrada" });
  if (sessao.mesa.mestreId !== req.usuarioId) {
    return res.status(403).json({ erro: "Só o mestre exclui sessões" });
  }
  await prisma.sessao.delete({ where: { id } });
  res.status(204).send();
});
// Registrar presenças de uma sessão (só o mestre)
// Corpo: { "presencas": [ { "usuarioId": 2, "presente": true }, ... ] }
router.post("/sessoes/:id/presencas", autenticar, async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const sessao = await prisma.sessao.findUnique({
    where: { id },
    include: { mesa: true },
  });
  if (!sessao) return res.status(404).json({ erro: "Sessão não encontrada" });
  if (sessao.mesa.mestreId !== req.usuarioId) {
    return res.status(403).json({ erro: "Só o mestre registra presenças" });
  }
  const lista = req.body.presencas;
  if (!Array.isArray(lista) || lista.length === 0) {
    return res.status(400).json({ erro: "Envie a lista de presenças" });
  }
  const inscritos = await prisma.inscricao.findMany({
    where: { mesaId: sessao.mesaId, status: "confirmada" },
    select: { usuarioId: true },
  });
  const validos = new Set(inscritos.map((i) => i.usuarioId));
  for (const p of lista) {
    if (!validos.has(p.usuarioId)) {
      return res
        .status(400)
        .json({ erro: `Usuário ${p.usuarioId} não está inscrito nesta mesa` });
    }
  }
  await prisma.$transaction(
    lista.map((p) =>
      prisma.presenca.upsert({
        where: { sessaoId_usuarioId: { sessaoId: id, usuarioId: p.usuarioId } },
        update: { presente: Boolean(p.presente) },
        create: { sessaoId: id, usuarioId: p.usuarioId, presente: Boolean(p.presente) },
      })
    )
  );
  const presencas = await prisma.presenca.findMany({
    where: { sessaoId: id },
    include: { usuario: { select: { id: true, nome: true } } },
    orderBy: { id: "asc" },
  });
  res.json(presencas.map(formatarPresenca));
});
export default router;