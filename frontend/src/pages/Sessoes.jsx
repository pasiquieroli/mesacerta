import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
function formatarData(iso) {
 return new Date(iso).toLocaleString("pt-BR", {
 dateStyle: "full",
 timeStyle: "short",
 });
}
export default function Sessoes() {
 const { id } = useParams();
 const [mesa, setMesa] = useState(null);
 const [jogadores, setJogadores] = useState([]);
 const [sessoes, setSessoes] = useState([]);
 const [erro, setErro] = useState("");
 const [mensagem, setMensagem] = useState("");
 const [carregando, setCarregando] = useState(true);
 const [ocupado, setOcupado] = useState(false);
 const [novaData, setNovaData] = useState("");
 const [novoResumo, setNovoResumo] = useState("");
 const [editando, setEditando] = useState(null); // sessão com a lista de presença aberta
 const [marcas, setMarcas] = useState({}); // usuarioId -> presente?

 const carregar = useCallback(async () => {
 try {
 const [m, p, s] = await Promise.all([
 api.get(`/mesas/${id}`),
 api.get(`/mesas/${id}/participantes`),
 api.get(`/mesas/${id}/sessoes`),
 ]);
 setMesa(m.data);
 setJogadores(p.data.filter((x) => x.papel === "jogador"));
 setSessoes(s.data);
 } catch (err) {
 setErro(err.response?.data?.erro || "Não foi possível carregar as sessões");
 } finally {
 setCarregando(false);
 }
 }, [id]);
 useEffect(() => {
 carregar();
 }, [carregar]);
 async function criarSessao(e) {
 e.preventDefault();
 setErro("");
 setMensagem("");
 if (!novaData) {
 setErro("Informe a data e a hora da sessão");
 return;
 }
 setOcupado(true);
 try {
 await api.post(`/mesas/${id}/sessoes`, {
 data: new Date(novaData).toISOString(),
 resumo: novoResumo,
 });
 setNovaData("");
 setNovoResumo("");
 setMensagem("Sessão registrada!");
 await carregar();
 } catch (err) {
 setErro(err.response?.data?.erro || "Erro ao registrar a sessão");
 }
 setOcupado(false);
 }
 function abrirPresencas(sessao) {
 const atual = {};
 jogadores.forEach((j) => {
 const reg = sessao.presencas.find((p) => p.usuarioId === j.usuarioId);
 atual[j.usuarioId] = reg ? reg.presente : true;
 });
 setMarcas(atual);
 setEditando(sessao.id);
 setErro("");
 setMensagem("");
 }
 async function salvarPresencas(sessaoId) {
 setErro("");
 setMensagem("");
 setOcupado(true);
 try {
 await api.post(`/sessoes/${sessaoId}/presencas`, {
 presencas: jogadores.map((j) => ({
 usuarioId: j.usuarioId,
 presente: Boolean(marcas[j.usuarioId]),
 })),
 });
 setEditando(null);
 setMensagem("Presenças salvas!");
 await carregar();
 } catch (err) {
 setErro(err.response?.data?.erro || "Erro ao salvar as presenças");
 }
 setOcupado(false);
 }
 async function excluirSessao(sessaoId) {
    if (!window.confirm("Excluir esta sessão e as presenças dela?")) return;
 setErro("");
 setMensagem("");
 setOcupado(true);
 try {
 await api.delete(`/sessoes/${sessaoId}`);
 setMensagem("Sessão excluída.");
 await carregar();
 } catch (err) {
 setErro(err.response?.data?.erro || "Erro ao excluir a sessão");
 }
 setOcupado(false);
 }
 if (carregando) return <p>Carregando...</p>;
 if (!mesa) {
 return (
 <div>
 <Link to={`/mesas/${id}`}>&larr; Voltar</Link>
 {erro && <p className="erro">{erro}</p>}
 </div>
 );
 }
 return (
 <div>
 <p>
 <Link to={`/mesas/${id}`}>&larr; Voltar para {mesa.titulo}</Link>
 </p>
 <h1>Sessões e presença</h1>
 {mesa.souMestre && (
 <div className="cartao">
 <h3>Registrar sessão</h3>
 <form className="formulario" onSubmit={criarSessao}>
 <label>
 Data e hora
 <input
 type="datetime-local"
 value={novaData}
 onChange={(e) => setNovaData(e.target.value)}
 />
 </label>
 <label>
 Resumo
 <textarea
 rows={3}
 value={novoResumo}
 onChange={(e) => setNovoResumo(e.target.value)}
 />
 </label>
 <button type="submit" disabled={ocupado}>
 Registrar sessão
 </button>
 </form>
 </div>
 )}
 {mensagem && <p className="ok">{mensagem}</p>}
 {erro && <p className="erro">{erro}</p>}
 {sessoes.length === 0 && <p>Nenhuma sessão registrada ainda.</p>}
 {sessoes.map((s) => {
 const presentes = s.presencas.filter((p) => p.presente).length;
 return (
 <div className="cartao" key={s.id}>
 <h3>{formatarData(s.data)}</h3>
 {s.resumo && <p>{s.resumo}</p>}
 <p className="info">
 {s.presencas.length === 0
 ? "Presença ainda não registrada"
 : `Presentes: ${presentes} de ${s.presencas.length}`}
 </p>
 <p>
 {s.presencas.map((p) => (
   <span
     className={p.presente ? "etiqueta" : "etiqueta ausente"}
     key={p.usuarioId}

     >

    {p.nome}: {p.presente ? "presente" : "ausente"}
 </span>
 ))}
 </p>
 {mesa.souMestre && editando !== s.id && (
 <div className="linha">
 <button
 onClick={() => abrirPresencas(s)}
 disabled={ocupado || jogadores.length === 0}
 >
 Registrar presenças
 </button>
 <button
 className="perigo"
 onClick={() => excluirSessao(s.id)}
 disabled={ocupado}
 >
 Excluir sessão
 </button>
 </div>
 )}
 {mesa.souMestre && jogadores.length === 0 && (
 <p className="info">Nenhum jogador inscrito para marcar presença.</p>
 )}
 {editando === s.id && (
 <div>
 <p className="info">Marque quem compareceu:</p>
 {jogadores.map((j) => (
 <label className="checagem" key={j.usuarioId}>
 <input
 type="checkbox"
 checked={Boolean(marcas[j.usuarioId])}
 onChange={(e) =>
 setMarcas({ ...marcas, [j.usuarioId]: e.target.checked })
 }
 />
 {j.nome}
 </label>
 ))}
 <div className="linha">
 <button onClick={() => salvarPresencas(s.id)} disabled={ocupado}>
 Salvar presenças
 </button>
 <button className="secundario" onClick={() => setEditando(null)}>
 Cancelar
 </button>
 </div>
 </div>
 )}
 </div>
 );
 })}
 </div>
 );
}

