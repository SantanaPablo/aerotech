import ListadoNotas from "../../components/ListadoNotas";

export default function Salidas({ usuario, hangares = false }) {
  return <ListadoNotas key={hangares ? "hangares" : "general"} tipo="Salida" usuario={usuario} hangares={hangares} />;
}
