import ListadoNotas from "../../components/ListadoNotas";

export default function Entradas({ usuario, hangares = false }) {
  return <ListadoNotas key={hangares ? "hangares" : "general"} tipo="Entrada" usuario={usuario} hangares={hangares} />;
}
