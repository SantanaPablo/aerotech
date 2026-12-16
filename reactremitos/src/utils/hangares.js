import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, FileText } from 'lucide-react';

const secciones = [
  { ruta: 'entradas', titulo: 'Entradas Hangares', icono: ArrowDownToLine },
  { ruta: 'salidas', titulo: 'Salidas Hangares', icono: ArrowUpFromLine },
  { ruta: 'remitos', titulo: 'Remitos Hangares', icono: FileText },
  { ruta: 'pendientes', titulo: 'Pendientes Hangares', icono: ClipboardCheck },
];

export function seccionesHangares() {
  return secciones;
}
