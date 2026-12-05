import Dados from "../components/Dados";

export default function PaginaDados() {
  return (
    <div>
      <h1>Dados</h1>
      <p className="info">Role qualquer dado de RPG. O histórico guarda as últimas 10 rolagens.</p>
      <Dados />
    </div>
  );
}