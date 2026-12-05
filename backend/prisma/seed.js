// Popula o banco com dados de exemplo (os mesmos do mock do frontend).
// Pode rodar mais de uma vez: não duplica o que já existe.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function usuario(nome, email) {
  const senhaHash = await bcrypt.hash("123456", 10);
  return prisma.usuario.upsert({
    where: { email },
    update: {},
    create: { nome, email, senhaHash },
  });
}
async function mesa(dados) {
  const existente = await prisma.mesa.findFirst({ where: { titulo: dados.titulo } });
  return existente || prisma.mesa.create({ data: dados });
}
async function inscrever(mesaId, usuarios) {
  for (const u of usuarios) {
    await prisma.inscricao.upsert({
      where: { mesaId_usuarioId: { mesaId, usuarioId: u.id } },
      update: { status: "confirmada" },
      create: { mesaId, usuarioId: u.id },
    });
  }
}
async function main() {
  const nicolas = await usuario("Nicolas", "nicolas@email.com");
  const maria = await usuario("Maria", "maria@email.com");
  const lia = await usuario("Lia", "lia@email.com");
  const j1 = await usuario("Caio", "caio@email.com");
  const j2 = await usuario("Bia", "bia@email.com");
  const j3 = await usuario("Davi", "davi@email.com");
  const j4 = await usuario("Eva", "eva@email.com");
  const strahd = await mesa({
    titulo: "A Maldição de Strahd",
    sistema: "D&D 5e",
    descricao: "Horror gótico em Barovia.",
    dataHora: new Date("2026-12-05T19:00:00"),
    vagas: 4,
    mestreId: nicolas.id,
  });
  const ordem = await mesa({
    titulo: "Ordem Paranormal: Calamidade",
    sistema: "Ordem Paranormal",
    descricao: "Investigação sobrenatural para iniciantes.",
    dataHora: new Date("2026-12-06T15:00:00"),
    vagas: 5,
    mestreId: maria.id,
  });
  const valkaria = await mesa({
    titulo: "Tormenta20: O Chamado de Valkaria",
    sistema: "Tormenta20",
    descricao: "Aventura clássica de Arton para grupos novos.",
    dataHora: new Date("2026-12-08T20:00:00"),
    vagas: 4,
    mestreId: nicolas.id,
  });
  const cthulhu = await mesa({
    titulo: "Call of Cthulhu: Sombras em Innsmouth",
    sistema: "Call of Cthulhu",
    descricao: "Mistério e horror cósmico (usa a ficha genérica).",
    dataHora: new Date("2026-12-09T19:00:00"),
    vagas: 5,
    mestreId: maria.id,
  });
  const pathfinder = await mesa({
    titulo: "Pathfinder: Idade das Cinzas",
    sistema: "Pathfinder",
    descricao: "Mesa de exemplo lotada, para testar o erro de vagas.",
    dataHora: new Date("2026-12-10T18:00:00"),
    vagas: 4,
    mestreId: maria.id,
  });
  await inscrever(strahd.id, [lia, j1]);
  await inscrever(ordem.id, [lia, j1, j2, j3]);
  await inscrever(valkaria.id, [j1]);
  await inscrever(cthulhu.id, [j1, j2]);
  await inscrever(pathfinder.id, [j1, j2, j3, j4]);
  // Um personagem de exemplo (Elara, da Lia, na mesa de Strahd)
  const ficha = {
    atributos: {
      forca: 8,
      destreza: 14,
      constituicao: 12,
      inteligencia: 17,
      sabedoria: 13,
      carisma: 10,
    },
    recursos: { pv: { atual: 14, max: 18 } },
    estatisticas: { ca: 12, deslocamento: 9 },
    inventario: [
      { nome: "Grimório", qtd: 1 },
      { nome: "Poção de cura", qtd: 2 },
    ],
    habilidades: "Mísseis Mágicos, Escudo Arcano, Detectar Magia",
  };
  await prisma.personagem.upsert({
    where: { mesaId_usuarioId: { mesaId: strahd.id, usuarioId: lia.id } },
    update: {},
    create: {
      nome: "Elara Ventosul",
      classe: "Maga",
      nivel: 3,
      notas: "Elfa curiosa que estuda magia antiga.",
      ficha,
      mesaId: strahd.id,
      usuarioId: lia.id,
    },
  });
  // Uma sessão passada de Strahd, com presenças (para testar presença e avaliação)
  const jaTem = await prisma.sessao.findFirst({
    where: { mesaId: strahd.id, resumo: "Chegada a Barovia" },
  });
  if (!jaTem) {
    await prisma.sessao.create({
      data: {
        mesaId: strahd.id,
        data: new Date("2026-11-28T19:00:00"),
        resumo: "Chegada a Barovia",
        presencas: {
          create: [
            { usuarioId: lia.id, presente: true },
            { usuarioId: j1.id, presente: false },
          ],
        },
      },
    });
  }
  console.log("Banco populado. Senha de todos os usuários de exemplo: 123456");
  console.log("Logins: nicolas@, maria@, lia@, caio@, bia@, davi@, eva@email.com");
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());