import { Link } from "react-router-dom";
export default function NaoEncontrada() {
 return (
 <div>
 <h1>Página não encontrada</h1>
 <p>O endereço que você abriu não existe.</p>
 <p>
 <Link to="/">Voltar para as mesas</Link>
 </p>
 </div>
 );
}
