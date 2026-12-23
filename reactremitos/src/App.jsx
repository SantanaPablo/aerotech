import './css/Aerotech.css';
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';

import { getToken, hasRol, isTokenExpired, puedeGuardarRemito } from './utils/api.js';

import Login from './pages/Login';
import Home from './pages/Home';
import Hangares from './pages/Hangares';
import Dashboard from './pages/Dashboard.jsx'; 
import DashboardSalidas from './pages/DashboardSalidas.jsx'; 

import Salidas from './pages/Salidas/Salidas';
import CrearNotaSalida from './pages/Salidas/CrearNotaSalida';
import VerNotaSalida from './pages/Salidas/VerNotaSalida';

import Entradas from './pages/Entradas/Entradas';
import CrearNotaEntrada from './pages/Entradas/CrearNotaEntrada';
import VerNotaEntrada from './pages/Entradas/VerNotaEntrada';

import AprobacionesPendientes from './pages/AprobacionesPendientes';

import Remitos from './pages/Remitos/Remitos';
import VerRemito from './pages/Remitos/VerRemito';
import CrearRemito from './pages/Remitos/CrearRemito';
import EditarRemito from './pages/Remitos/EditarRemito';
import GenerarEtiquetas from './pages/Remitos/GenerarEtiquetas';

import NotaPSA from './pages/NotaPSA';
import MonitorImpresoras from './pages/MonitorImpresoras.jsx';
import MonitorSwitches from './pages/MonitorSwitches/MonitorSwitches.jsx';
import DariOs from './pages/DariOs.jsx';
import Perfil from './pages/Perfil.jsx';

import { ChevronRight, Menu } from 'lucide-react';
import MenuLateral from './components/MenuLateral';
import { seccionesHangares } from './utils/hangares';
import NetworkStatus from './components/NetworkStatus';
import PwaUpdater from './components/PwaUpdater';

import './css/NotaSalidaPrint.css';
import './css/VerRemito.css';
import './css/NotaPSA.css';

const menuItems = [
  { title: 'Inicio', path: '/', roles: ['Admin', 'Tecnico', 'Hangares', 'Invitado'], icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { title: 'Salidas', path: '/salidas', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1' },
  { title: 'Remitos', path: '/remitos', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { title: 'Entradas', path: '/entradas', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1' },
  { title: 'Pendientes', path: '/pendientes', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { title: 'Hangares', path: '/hangares', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M3 21h18V8l-9-5-9 5v13Zm4 0V11h10v10M7 15h10m-10 3h10' },
  { title: 'Notas PSA', path: '/notaPSA', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z' },
  { title: 'Mon. Impresoras', path: '/monitor-impresoras', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z' },
  { title: 'Switches', path: '/monitor-switches', roles: ['Admin', 'Tecnico', 'Hangares'], icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01' },
  { title: 'DariOs', path: '/DariOs', roles: ['Admin', 'Tecnico', 'Hangares', 'Invitado'], icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { title: 'Perfil', path: '/perfil', roles: ['Admin', 'Tecnico', 'Hangares', 'Invitado'], icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
];

const MainLayout = ({ children, handleLogout, usuario }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const enHangares = /^\/hangares(?:\/|$)/i.test(location.pathname);
  const [, , seccion, detalle] = location.pathname.toLowerCase().split('/');
  const seccionActiva = enHangares && seccionesHangares().find(({ ruta }) => ruta === seccion);

  useEffect(() => {
    if (isTokenExpired()) handleLogout();
  }, [location.pathname, handleLogout]);

  useEffect(() => {
    if (!menuOpen) return;
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [menuOpen]);

  const menuFiltrado = menuItems.filter(item => hasRol(...item.roles));
  const usaFondoMonitor = ['/monitor-impresoras', '/DariOs', '/monitor-switches'].some(
    (ruta) => location.pathname.toLowerCase().startsWith(ruta.toLowerCase()),
  );
  const isFullWidthRoute = usaFondoMonitor || location.pathname.toLowerCase().startsWith('/notapsa');

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 print-layout-reset">
      {menuOpen && (
        <button type="button" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} className="no-print fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm xl:hidden" />
      )}
      <MenuLateral abierto={menuOpen} cerrar={() => setMenuOpen(false)} enHangares={enHangares} items={menuFiltrado} salir={handleLogout} usuario={usuario} />

      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden print-layout-reset">
        <header className="no-print z-10 flex h-16 shrink-0 items-center justify-between bg-[linear-gradient(110deg,#0b1428,#132a48,#103b4c)] px-4 shadow-md xl:hidden">
          <img src="/aerotech.png" alt="Aerotech" className="h-12 max-w-full object-contain" />
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú" aria-expanded={menuOpen} aria-controls="menu-lateral" className="rounded-lg p-2 text-sky-100 hover:bg-white/10">
            <Menu size={24} />
          </button>
        </header>

        <main className={`flex-1 overflow-y-auto ${usaFondoMonitor ? 'bg-slate-50' : 'at-area'} ${isFullWidthRoute ? 'p-0' : 'p-4 xl:p-8'} print-main-reset`}>
          <div className={`mx-auto ${isFullWidthRoute ? 'h-full w-full max-w-none' : 'max-w-8xl'}`}>
            {seccionActiva && (
              <nav aria-label="Ubicación en Hangares" className="no-print mb-4 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-600">
                <Link to="/hangares" className="rounded-md bg-sky-100 px-2.5 py-1 text-sky-900 hover:bg-sky-200">Hangares</Link>
                {detalle && (
                  <>
                    <ChevronRight aria-hidden="true" size={16} />
                    <Link to={`/hangares/${seccionActiva.ruta}`} className="text-sky-800 hover:underline">{seccionActiva.titulo}</Link>
                  </>
                )}
              </nav>
            )}
            {children}
          </div>
        </main>

        <footer className="no-print shrink-0 border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-500">
          &copy; 2026 - Aerotech.
        </footer>
      </div>
    </div>
  );
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('authToken'));
  const isLoggedIn = !!token && !isTokenExpired();
  const [usuario, setUsuario] = useState({ id: 0, nombre: '', legajo: '' });

  const handleAuthSuccess = (newToken) => {
    setToken(newToken);
    localStorage.setItem('authToken', newToken);
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('authToken');
  };

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    try {
      const payloadBase64 = token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));

      setUsuario({
        id: parseInt(payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']),
        nombre: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || '',
        legajo: payload['Legajo'] || ''
      });
    } catch (e) {
      console.error('Error al decodificar el token:', e);
    }
  }, [token]);

  return (
    <>
      <NetworkStatus />
      <PwaUpdater />
      <Router>
        <Routes>
          <Route path="/login" element={isLoggedIn ? <Navigate to="/" replace /> : <Login handleAuthSuccess={handleAuthSuccess} />} />
          <Route path="/DariOs" element={<DariOs />} />

          <Route path="*" element={!isLoggedIn ? <Navigate to="/login" replace /> : (
            <MainLayout handleLogout={handleLogout} usuario={usuario}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/notaPSA" element={<NotaPSA token={token} />} />
                <Route path="/monitor-impresoras" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <MonitorImpresoras /> : <Navigate to="/" replace />} />

                <Route path="/salidas" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Salidas token={token} usuario={usuario} /> : <Navigate to="/" replace />} />
                <Route path="/salidas/crearnotasalida" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <CrearNotaSalida token={token} /> : <Navigate to="/" replace />} />
                <Route path="/salidas/vernotasalida/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerNotaSalida usuario={usuario} /> : <Navigate to="/" replace />} />

                <Route path="/entradas" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Entradas token={token} /> : <Navigate to="/" replace />} />
                <Route path="/entradas/crearnotaentrada" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <CrearNotaEntrada token={token} /> : <Navigate to="/" replace />} />
                <Route path="/entradas/vernotaentrada/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerNotaEntrada /> : <Navigate to="/" replace />} />

                <Route path="/pendientes" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <AprobacionesPendientes usuario={usuario} /> : <Navigate to="/" replace />} />

                <Route path="/remitos" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Remitos token={token} /> : <Navigate to="/" replace />} />
                <Route path="/remitos/verremito/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerRemito /> : <Navigate to="/" replace />} />
                <Route path="/remitos/crearremito" element={puedeGuardarRemito() ? <CrearRemito token={token} /> : <Navigate to="/" replace />} />
                <Route path="/remitos/editarremito/:id" element={puedeGuardarRemito() ? <EditarRemito token={token} /> : <Navigate to="/" replace />} />
                <Route path="/remitos/etiquetas/:id" element={hasRol('Admin') ? <GenerarEtiquetas /> : <Navigate to="/" replace />} />

                <Route path="/hangares" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Hangares /> : <Navigate to="/" replace />} />
                <Route path="/hangares/salidas" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Salidas hangares token={token} usuario={usuario} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/salidas/crearnotasalida" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <CrearNotaSalida hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/salidas/vernotasalida/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerNotaSalida hangares usuario={usuario} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/entradas" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Entradas hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/entradas/crearnotaentrada" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <CrearNotaEntrada hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/entradas/vernotaentrada/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerNotaEntrada hangares /> : <Navigate to="/" replace />} />
                <Route path="/hangares/pendientes" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <AprobacionesPendientes hangares usuario={usuario} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/remitos" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Remitos hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/remitos/verremito/:id" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <VerRemito hangares /> : <Navigate to="/" replace />} />
                <Route path="/hangares/remitos/crearremito" element={puedeGuardarRemito(true) ? <CrearRemito hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/remitos/editarremito/:id" element={puedeGuardarRemito(true) ? <EditarRemito hangares token={token} /> : <Navigate to="/" replace />} />
                <Route path="/hangares/remitos/etiquetas/:id" element={hasRol('Admin') ? <GenerarEtiquetas hangares /> : <Navigate to="/" replace />} />

                <Route path="/dashboard" element={hasRol('Admin') ? <Dashboard token={token} /> : <Navigate to="/" replace />} />
                <Route path="/dashboardSalidas" element={hasRol('Admin') ? <DashboardSalidas token={token} /> : <Navigate to="/" replace />} />
                <Route path="/perfil" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <Perfil /> : <Navigate to="/" replace />} />
                
                <Route path="/monitor-switches" element={hasRol('Admin', 'Tecnico', 'Hangares') ? <MonitorSwitches /> : <Navigate to="/" replace />} />

                <Route path="*" element={<h1 className="text-2xl font-bold text-gray-700">404 | Página no encontrada</h1>} />
              </Routes>
            </MainLayout>
          )} />
        </Routes>
      </Router>
    </>
  );
}
