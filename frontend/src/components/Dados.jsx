import { useState } from "react";
import { FACES, lerExpressao, rolar } from "../fichas/dados";

export default function Dados() {
  const [faces, setFaces] = useState(20);
  const [qtd, setQtd] = useState(1);
  const [mod, setMod] = useState(0);
  const [modo, setModo] = useState("normal");
  const [expressao, setExpressao] = useState("");
  const [erro, setErro] = useState("");
  const [historico, setHistorico] = useState([]);

  function registrar(rolagem) {
    setHistorico((h) => [rolagem, ...h].slice(0, 10));
  }

  function rolarMontado() {
    setErro("");
    const q = Math.min(20, Math.max(1, Math.round(Number(qtd) || 1)));
    const m = Math.min(50, Math.max(-50, Math.round(Number(mod) || 0)));
    registrar(rolar({ qtd: q, faces, mod: m }, modo));
  }

  function rolarTexto(e) {
    e.preventDefault();
    const exp = lerExpressao(expressao);
    if (!exp) {
      setErro("Expressão inválida. Exemplos: d20, 2d6+3, 4d8-1");
      return;
    }
    setErro("");
    registrar(rolar(exp, modo));
  }

  const ultimo = historico[0];

  return (
    <div className="cartao">
      <div className="dados-faces">
        {FACES.map((f) => (
          <button
            type="button"
            key={f}
            className={f === faces ? "face ativo" : "face"}
            onClick={() => setFaces(f)}
          >
            d{f}
          </button>
        ))}
      </div>

      <div className="linha">
        <label>
          Quantidade{" "}
          <input
            type="number"
            min="1"
            max="20"
            value={qtd}
            onChange={(e) => setQtd(e.target.value)}
          />
        </label>
        <label>
          Modificador{" "}
          <input
            type="number"
            min="-50"
            max="50"
            value={mod}
            onChange={(e) => setMod(e.target.value)}
          />
        </label>
        <label>
          Modo{" "}
          <select value={modo} onChange={(e) => setModo(e.target.value)}>
            <option value="normal">Normal</option>
            <option value="vantagem">Vantagem</option>
            <option value="desvantagem">Desvantagem</option>
          </select>
        </label>
        <button type="button" onClick={rolarMontado}>
          Rolar {qtd}d{faces}
        </button>
      </div>
      <p className="info">Vantagem e desvantagem só valem para 1d20 (rola 2 e fica o maior ou o menor).</p>

      <form className="linha" onSubmit={rolarTexto}>
        <input
          placeholder="Ou digite: 2d6+3"
          value={expressao}
          onChange={(e) => setExpressao(e.target.value)}
        />
        <button type="submit">Rolar expressão</button>
      </form>
      {erro && <p className="erro">{erro}</p>}

      {ultimo && (
        <div className="resultado-dado">
          <div className="grande">{ultimo.total}</div>
          <div>
            {ultimo.descricao}
            {ultimo.modo !== "normal" && ` com ${ultimo.modo}`}: [{ultimo.dados.join(", ")}]
            {ultimo.critico && " - 20 natural!"}
            {ultimo.falha && " - 1 natural..."}
          </div>
        </div>
      )}

      {historico.length > 1 && (
        <div>
          <p className="info">Rolagens anteriores:</p>
          {historico.slice(1).map((r) => (
            <div className="info" key={r.id}>
              {r.descricao}: [{r.dados.join(", ")}] = <strong>{r.total}</strong>
            </div>
          ))}
        </div>
      )}

      {historico.length > 0 && (
        <p>
          <button type="button" className="secundario" onClick={() => setHistorico([])}>
            Limpar histórico
          </button>
        </p>
      )}
    </div>
  );
}