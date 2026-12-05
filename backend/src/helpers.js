import prisma from "./db.js";
// Converte o id da URL em número. Retorna null se for inválido.
export function lerId(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}
// Condição do Prisma: o usuário é o mestre da mesa ou tem inscrição confirmada
export function participaDe(usuarioId) {
  return {
    OR: [
      { mestreId: usuarioId },
      { inscricoes: { some: { usuarioId, status: "confirmada" } } },
    ],
  };
}
// O usuário participa desta mesa (que já foi buscada no banco)?
export async function ehParticipante(mesa, usuarioId) {
  if (mesa.mestreId === usuarioId) return true;
  const inscricao = await prisma.inscricao.findUnique({
    where: { mesaId_usuarioId: { mesaId: mesa.id, usuarioId } },
  });
  return inscricao?.status === "confirmada";
}
// Os dois usuários já participaram de uma mesma mesa?
export async function dividiramMesa(a, b) {
  const mesa = await prisma.mesa.findFirst({
    where: { AND: [participaDe(a), participaDe(b)] },
    select: { id: true },
  });
  return Boolean(mesa);
}