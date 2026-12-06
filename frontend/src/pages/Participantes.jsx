import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import api from "../api";
export default function Participantes() {
 const { id } = useParams();
 const { usuario } = useOutletContext();
 const [mesa, setMesa] = useState(null);
 const [lista, setLista] = useState([]);
 const [erro, setErro] = useState("");
 const [carregando, setCarregando] = useState(true);
 useEffect(() => {
   Promise.all([api.get(`/mesas/${id}`), api.get(`/mesas/${id}/participantes`)])
     .then(([m, p]) => {
       setMesa(m.data);
       setLista(p.data);
 })
.catch((err) =>
 setErro(err.response?.data?.erro || "Não foi possível carregar os participantes")
 )
 .finally(() => setCarregando(false));
 }, [id]);
 if (carregando) return <p>Carregando...</p>;
 if (erro) {
 return (
 <div>
 <Link to={`/mesas/${id}`}>&larr; Voltar</Link>
 <p className="erro">{erro}</p>
 </div>
 );
 }
 return (
 <div>
 <p>
 <Link to={`/mesas/${id}`}>&larr; Voltar para {mesa.titulo}</Link>
 </p>
 <h1>Participantes</h1>
 <p className="info">Clique em um nome para ver as avaliações e avaliar.</p>
 {lista.map((p) => (
 <div className="cartao" key={p.usuarioId}>
 <h3>
 <Link to={`/usuarios/${p.usuarioId}`}>{p.nome}</Link>
 </h3>
 <p className="info">
 <span className="etiqueta">{p.papel === "mestre" ? "Mestre" : "Jogador"}</span>
 {p.usuarioId === usuario.id && <span className="etiqueta">Você</span>}
 </p>
 </div>
 ))}
 </div>
 );
}
