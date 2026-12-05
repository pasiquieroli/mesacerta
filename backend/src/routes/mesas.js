import { Router } from "express";
import prisma from "../db.js";
import { autenticar } from "../middleware/auth.js";
import { lerId } from "../helpers.js";
const router = Router();
router.use(autenticar);
const incluir = {
  mestre: { select: { id: true, nome: true } },
  inscricoes: { select: { status: true, usuarioId: true } },
};
// Monta a resposta com vagas ocupadas, restantes e se o usuário está inscrito
function formatar(mesa, usuarioId) {
  const confirmadas = mesa.inscricoes.filter((i) => i.status === "confirmada");
  const { inscricoes, ...resto } = mesa;
  return {
    ...resto,
    vagasOcupadas: confirmadas.length,
    vagasRestantes: mesa.vagas - confirmadas.length,
    inscrito: confirmadas.some((i) => i.usuarioId === usuarioId),
    souMestre: mesa.mestreId === usuarioId,
  };
}
// Listar mesas (filtros opcionais: ?sistema=D&D&data=2026-12-05)
router.get("/", async (req, res) => {
  const { sistema, data } = req.query;
  const where = {};
  if (sistema) where.sistema = { contains: sistema, mode: "insensitive" };
  if (data) {
    const inicio = new Date(`${data}T00:00:00`);
    const fim = new Date(`${data}T23:59:59.999`);
    if (!isNaN(inicio)) where.dataHora = { gte: inicio, lte: fim };
  }
  const mesas = await prisma.mesa.findMany({
    where,
    include: incluir,
    orderBy: { dataHora: "asc" },
  });
  res.json(mesas.map((m) => formatar(m, req.usuarioId)));
});
// Ver uma mesa
router.get("/:id", async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id }, include: incluir });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  res.json(formatar(mesa, req.usuarioId));
});
// Criar mesa (quem cria vira o mestre)
router.post("/", async (req, res) => {
  const { titulo, sistema, descricao, dataHora, vagas } = req.body;
  if (!titulo || !sistema || !descricao || !dataHora) {
    return res
      .status(400)
      .json({ erro: "Preencha título, sistema, descrição e data/hora" });
  }
  const data = new Date(dataHora);
  if (isNaN(data)) return res.status(400).json({ erro: "Data/hora inválida" });
  const qtd = Number(vagas);
  if (!Number.isInteger(qtd) || qtd < 1) {
    return res.status(400).json({ erro: "Vagas deve ser um número inteiro maior que 0" });
  }

    const mesa = await prisma.mesa.create({
    data: {
      titulo,
      sistema,
      descricao,
      dataHora: data,
      vagas: qtd,
      mestreId: req.usuarioId,
    },
    include: incluir,
  });
  res.status(201).json(formatar(mesa, req.usuarioId));
});
// Editar mesa (só o mestre)
router.put("/:id", async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id }, include: incluir });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  if (mesa.mestreId !== req.usuarioId) {
    return res.status(403).json({ erro: "Só o mestre pode editar esta mesa" });
  }
  const { titulo, sistema, descricao, dataHora, vagas } = req.body;
  const dados = {};
  if (titulo) dados.titulo = titulo;
  if (sistema) dados.sistema = sistema;
  if (descricao) dados.descricao = descricao;
  if (dataHora) {
    const data = new Date(dataHora);
    if (isNaN(data)) return res.status(400).json({ erro: "Data/hora inválida" });
    dados.dataHora = data;
  }
  if (vagas !== undefined) {
    const qtd = Number(vagas);
    const ocupadas = mesa.inscricoes.filter((i) => i.status === "confirmada").length;
    if (!Number.isInteger(qtd) || qtd < 1) {
      return res.status(400).json({ erro: "Vagas inválidas" });
    }
    if (qtd < ocupadas) {
      return res
        .status(400)
        .json({ erro: `Já existem ${ocupadas} jogadores inscritos; vagas não pode ser menor` });
    }
    dados.vagas = qtd;
  }
  const atualizada = await prisma.mesa.update({
    where: { id },
    data: dados,
    include: incluir,
  });
  res.json(formatar(atualizada, req.usuarioId));
});
// Excluir mesa (só o mestre)
router.delete("/:id", async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id } });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  if (mesa.mestreId !== req.usuarioId) {
    return res.status(403).json({ erro: "Só o mestre pode excluir esta mesa" });
  }
  await prisma.mesa.delete({ where: { id } });
  res.status(204).send();
});
// Inscrever-se em uma mesa
router.post("/:id/inscricao", async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } });
   if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  // Regra 1: o mestre não se inscreve na própria mesa
  if (mesa.mestreId === req.usuarioId) {
    return res.status(400).json({ erro: "O mestre não pode se inscrever na própria mesa" });
  }
  // Regra 2: não pode se inscrever duas vezes
  const existente = await prisma.inscricao.findUnique({
    where: { mesaId_usuarioId: { mesaId, usuarioId: req.usuarioId } },
  });
  if (existente?.status === "confirmada") {
    return res.status(409).json({ erro: "Você já está inscrito nesta mesa" });
  }
  // Regra 3: limite de vagas
  const ocupadas = await prisma.inscricao.count({
    where: { mesaId, status: "confirmada" },
  });
  if (ocupadas >= mesa.vagas) {
    return res.status(409).json({ erro: "Mesa lotada" });
  }
  // Regra 4: sem conflito de horário (mesa no mesmo horário, como jogador ou mestre)
  const conflito = await prisma.mesa.findFirst({
    where: {
      id: { not: mesaId },
      dataHora: mesa.dataHora,
      OR: [
        { mestreId: req.usuarioId },
        { inscricoes: { some: { usuarioId: req.usuarioId, status: "confirmada" } } },
      ],
    },
  });
  if (conflito) {
    return res
      .status(409)
      .json({ erro: `Conflito de horário com a mesa "${conflito.titulo}"` });
  }
  // Se tinha cancelado antes, reativa; senão, cria
  const inscricao = existente
    ? await prisma.inscricao.update({
        where: { id: existente.id },
        data: { status: "confirmada" },
      })
    : await prisma.inscricao.create({
        data: { mesaId, usuarioId: req.usuarioId },
      });
  res.status(201).json(inscricao);
});
// Cancelar inscrição
router.delete("/:id/inscricao", async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const inscricao = await prisma.inscricao.findUnique({
    where: { mesaId_usuarioId: { mesaId, usuarioId: req.usuarioId } },
  });
  if (!inscricao || inscricao.status !== "confirmada") {
    return res.status(404).json({ erro: "Você não está inscrito nesta mesa" });
  }
  await prisma.inscricao.update({
    where: { id: inscricao.id },
    data: { status: "cancelada" },
  });
  res.status(204).send();
});
// Participantes da mesa (só quem participa): o mestre primeiro, depois os inscritos
router.get("/:id/participantes", async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({
    where: { id },
    include: {
      mestre: { select: { id: true, nome: true } },
      inscricoes: {
        where: { status: "confirmada" },
        include: { usuario: { select: { id: true, nome: true } } },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  const participa =
    mesa.mestreId === req.usuarioId ||
    mesa.inscricoes.some((i) => i.usuarioId === req.usuarioId);
  if (!participa) {
    return res.status(403).json({ erro: "Só participantes da mesa veem a lista" });
  }
  res.json([
    { usuarioId: mesa.mestre.id, nome: mesa.mestre.nome, papel: "mestre" },
    ...mesa.inscricoes.map((i) => ({
      usuarioId: i.usuario.id,
      nome: i.usuario.nome,
      papel: "jogador",
    })),
  ]);
});
export default router;