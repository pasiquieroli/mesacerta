export const FACES = [4, 6, 8, 10, 12, 20, 100];

function sortear(faces) {
  return Math.floor(Math.random() * faces) + 1;
}

// Lê expressões como "d20", "2d6+3" ou "4d8-1". Retorna null se for inválida.
export function lerExpressao(texto) {
  const t = String(texto).toLowerCase().replace(/\s+/g, "");
  const m = t.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!m) return null;
  const qtd = m[1] === "" ? 1 : Number(m[1]);
  const faces = Number(m[2]);
  const mod = m[3] ? Number(m[3]) : 0;
  if (qtd < 1 || qtd > 100 || faces < 2 || faces > 1000) return null;
  return { qtd, faces, mod };
}

// Texto da rolagem, por exemplo "2d6+3"
export function descrever({ qtd, faces, mod }) {
  const m = mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : "";
  return `${qtd}d${faces}${m}`;
}

// modo: "normal", "vantagem" ou "desvantagem" (só vale para 1d20)
export function rolar(exp, modo = "normal") {
  const { qtd, faces, mod } = exp;
  const d20unico = qtd === 1 && faces === 20;
  const comVD = modo !== "normal" && d20unico;

  const dados = Array.from({ length: comVD ? 2 : qtd }, () => sortear(faces));
  const base = comVD
    ? modo === "vantagem"
      ? Math.max(...dados)
      : Math.min(...dados)
    : dados.reduce((soma, d) => soma + d, 0);

  return {
    id: Date.now() + Math.random(),
    descricao: descrever(exp),
    dados,
    modo: comVD ? modo : "normal",
    total: base + mod,
    critico: d20unico && base === 20,
    falha: d20unico && base === 1,
  };
}