import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, FileText } from 'lucide-react';
import { hasRol } from './api';

const secciones = [
  { ruta: 'entradas', titulo: 'Entradas Hangares', icono: ArrowDownToLine },
  { ruta: 'salidas', titulo: 'Salidas Hangares', icono: ArrowUpFromLine },
  { ruta: 'remitos', titulo: 'Remitos Hangares', icono: FileText },
  { ruta: 'pendientes', titulo: 'Pendientes Hangares', icono: ClipboardCheck, soloAdmin: true },
];

export function seccionesHangares() {
  return secciones.filter(({ soloAdmin }) => !soloAdmin || hasRol('Admin'));
}
