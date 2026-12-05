import { Router } from "express";
import prisma from "../db.js";
import { autenticar } from "../middleware/auth.js";
import { lerId, ehParticipante } from "../helpers.js";
const router = Router();
const LIMITE_FICHA = 20000; // tamanho máximo da ficha (caracteres de JSON)
// Confere a ficha. Devolve { valor } para gravar ou { erro } para recusar.
function validarFicha(ficha) {
  if (ficha === undefined) return { valor: {} };
  if (typeof ficha !== "object" || ficha === null || Array.isArray(ficha)) {
    return { erro: "A ficha deve ser um objeto" };
  }
  // Cada recurso (PV, PM, PE, SAN...) precisa ter 0 <= atual <= max
  const recursos =
    ficha.recursos && typeof ficha.recursos === "object" ? ficha.recursos : {};
  for (const [nome, r] of Object.entries(recursos)) {
    if (!r || !Number.isInteger(r.atual) || !Number.isInteger(r.max)) {
      return { erro: `Recurso ${nome} inválido` };
    }
    if (r.max < 1 || r.max > 999) {
      return { erro: `O máximo de ${nome} deve ficar entre 1 e 999` };
    }
    if (r.atual < 0 || r.atual > r.max) {
      return { erro: `O valor atual de ${nome} deve ficar entre 0 e ${r.max}` };
    }
  }
  if (
    ficha.inventario !== undefined &&
    (!Array.isArray(ficha.inventario) || ficha.inventario.length > 200)
  ) {
    return { erro: "Inventário inválido" };
  }
  if (JSON.stringify(ficha).length > LIMITE_FICHA) {
    return { erro: "Ficha grande demais" };
  }
  return { valor: ficha };
}
const incluirUsuario = { usuario: { select: { id: true, nome: true } } };
// Todos os personagens do usuário logado, com a mesa de cada um
router.get("/me/personagens", autenticar, async (req, res) => {
  const lista = await prisma.personagem.findMany({
    where: { usuarioId: req.usuarioId },
    include: { mesa: { select: { id: true, titulo: true, sistema: true } } },
    orderBy: { id: "desc" },
  });
  res.json(lista);
});
// Ver personagens de uma mesa (só quem participa dela)
router.get("/mesas/:id/personagens", autenticar, async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
  if (!(await ehParticipante(mesa, req.usuarioId))) {
    return res.status(403).json({ erro: "Só participantes da mesa veem os personagens" });
  }
  const personagens = await prisma.personagem.findMany({
    where: { mesaId },
    include: incluirUsuario,
    orderBy: { id: "asc" },
  });
  res.json(personagens);
});
// Criar personagem (jogador inscrito; um por mesa)
router.post("/mesas/:id/personagens", autenticar, async (req, res) => {
  const mesaId = lerId(req.params.id);
  if (!mesaId) return res.status(400).json({ erro: "Id inválido" });
  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } });
  if (!mesa) return res.status(404).json({ erro: "Mesa não encontrada" });
   const inscricao = await prisma.inscricao.findUnique({
    where: { mesaId_usuarioId: { mesaId, usuarioId: req.usuarioId } },
  });
  if (inscricao?.status !== "confirmada") {
    return res.status(403).json({ erro: "Inscreva-se na mesa para criar um personagem" });
  }
  const { nome, classe, nivel, notas, ficha } = req.body;
  if (!nome || !classe) {
    return res.status(400).json({ erro: "Informe nome e classe" });
  }
  const nivelNum = nivel === undefined ? 1 : Number(nivel);
  if (!Number.isInteger(nivelNum) || nivelNum < 1 || nivelNum > 20) {
    return res.status(400).json({ erro: "Nível deve ser um inteiro de 1 a 20" });
  }
  const v = validarFicha(ficha);
  if (v.erro) return res.status(400).json({ erro: v.erro });
  const jaTem = await prisma.personagem.findUnique({
    where: { mesaId_usuarioId: { mesaId, usuarioId: req.usuarioId } },
  });
  if (jaTem) {
    return res.status(409).json({ erro: "Você já tem um personagem nesta mesa" });
  }
  const personagem = await prisma.personagem.create({
    data: {
      nome,
      classe,
      nivel: nivelNum,
      notas: notas || "",
      ficha: v.valor,
      mesaId,
      usuarioId: req.usuarioId,
    },
    include: incluirUsuario,
  });
  res.status(201).json(personagem);
});
// Editar personagem (só o dono)
router.put("/personagens/:id", autenticar, async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const personagem = await prisma.personagem.findUnique({ where: { id } });
  if (!personagem) return res.status(404).json({ erro: "Personagem não encontrado" });
  if (personagem.usuarioId !== req.usuarioId) {
    return res.status(403).json({ erro: "Esse personagem não é seu" });
  }
  const { nome, classe, nivel, notas, ficha } = req.body;
  const dados = {};
  if (nome) dados.nome = nome;
  if (classe) dados.classe = classe;
  if (notas !== undefined) dados.notas = notas;
  if (nivel !== undefined) {
  const n = Number(nivel);
    if (!Number.isInteger(n) || n < 1 || n > 20) {
      return res.status(400).json({ erro: "Nível deve ser um inteiro de 1 a 20" });
    }
    dados.nivel = n;
  }
  if (ficha !== undefined) {
    const v = validarFicha(ficha);
    if (v.erro) return res.status(400).json({ erro: v.erro });
    dados.ficha = v.valor;
  }
  const atualizado = await prisma.personagem.update({
    where: { id },
    data: dados,
    include: incluirUsuario,
  });
  res.json(atualizado);
});

// Excluir personagem (só o dono)
router.delete("/personagens/:id", autenticar, async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido" });
  const personagem = await prisma.personagem.findUnique({ where: { id } });
  if (!personagem) return res.status(404).json({ erro: "Personagem não encontrado" });
  if (personagem.usuarioId !== req.usuarioId) {
    return res.status(403).json({ erro: "Esse personagem não é seu" });
  }
  await prisma.personagem.delete({ where: { id } });
  res.status(204).send();
});
export default router;


