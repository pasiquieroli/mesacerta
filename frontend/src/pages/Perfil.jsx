import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import api from "../api";
function Estrelas({ nota }) {
 return (
 <span className="estrelas">
 {"★".repeat(nota)}
 {"■".repeat(5 - nota)}
 </span>
 );
}
export default function Perfil() {
 const { id } = useParams();
 const { usuario } = useOutletContext();
 const [perfil, setPerfil] = useState(null);
 const [erro, setErro] = useState("");
 const [mensagem, setMensagem] = useState("");
 const [nota, setNota] = useState("5");
 const [comentario, setComentario] = useState("");
 const [enviando, setEnviando] = useState(false);
 const carregar = useCallback(async () => {
 try {
 const res = await api.get(`/usuarios/${id}/avaliacoes`);
 setPerfil(res.data);
 setNota(String(res.data.minhaAvaliacao?.nota ?? 5));
 setComentario(res.data.minhaAvaliacao?.comentario ?? "");
 setErro("");
 } catch (err) {
 setErro(err.response?.data?.erro || "Não foi possível carregar o perfil");
 }
 }, [id]);
 useEffect(() => {
 carregar();
 }, [carregar]);
 async function avaliar(e) {
 e.preventDefault();
 setErro("");
 setMensagem("");
 setEnviando(true);
 try {
 await api.post("/avaliacoes", {
 alvoId: Number(id),
 nota: Number(nota),
 comentario,
 });
 await carregar();
 setMensagem("Avaliação salva!");
 } catch (err) {
 setErro(err.response?.data?.erro || "Erro ao salvar a avaliação");
 }
 setEnviando(false);
 }
 if (!perfil) {
 return (
 <div>
 <Link to="/">&larr; Voltar</Link>
 {erro ? <p className="erro">{erro}</p> : <p>Carregando...</p>}
 </div>
 );
 }
 const ehEu = perfil.usuario.id === usuario.id;
 return (
 <div>
 <h1>{perfil.usuario.nome}</h1>
 {ehEu && <p className="info">Este é o seu perfil.</p>}
 <div className="cartao">
 {perfil.media === null ? (
 <p>Ainda sem avaliações.</p>
 ) : (
 <p>
 Média: <strong>{perfil.media} / 5</strong> ({perfil.total}{" "}
 {perfil.total === 1 ? "avaliação" : "avaliações"})
 </p>
 )}
 </div>
 {!ehEu && perfil.podeAvaliar && (
 <div className="cartao">
 <h3>{perfil.minhaAvaliacao ? "Atualizar minha avaliação" : "Avaliar"}</h3>
 <form className="formulario" onSubmit={avaliar}>
 <label>
 Nota
 <select value={nota} onChange={(e) => setNota(e.target.value)}>
 <option value="5">5 - Excelente</option>
 <option value="4">4 - Muito bom</option>
 <option value="3">3 - Bom</option>
 <option value="2">2 - Regular</option>
 <option value="1">1 - Ruim</option>
 </select>
 </label>
 <label>
 Comentário
 <textarea
 rows={3}
 value={comentario}
 onChange={(e) => setComentario(e.target.value)}
 />
 </label>
 <button type="submit" disabled={enviando}>
 {enviando ? "Salvando..." : "Salvar avaliação"}
 </button>
 </form>
 </div>
 )}
 {!ehEu && !perfil.podeAvaliar && (
 <p className="info">Você só pode avaliar quem já jogou na mesma mesa que você.</p>
 )}
 {mensagem && <p className="ok">{mensagem}</p>}
 {erro && <p className="erro">{erro}</p>}
 <h2>Avaliações recebidas</h2>
 {perfil.avaliacoes.length === 0 && <p>Nenhuma avaliação ainda.</p>}
 {perfil.avaliacoes.map((a) => (
 <div className="cartao" key={a.id}>
 <p>
 <Estrelas nota={a.nota} /> <span className="info">por {a.autor.nome}</span>
 </p>
 {a.comentario && <p>{a.comentario}</p>}
 </div>
 ))}
 </div>
 );
}