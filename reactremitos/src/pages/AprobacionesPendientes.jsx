import ListadoNotas from "../components/ListadoNotas";

export default function AprobacionesPendientes({ usuario, hangares = false }) {
  return <ListadoNotas key={hangares ? "hangares" : "general"} usuario={usuario} hangares={hangares} />;
}
