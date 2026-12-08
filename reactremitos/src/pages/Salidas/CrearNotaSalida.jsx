import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Save, AlertCircle, Scan } from 'lucide-react'; 
import { apiGet, apiPost, getToken } from '../../utils/api';
import ScannerModal from '../ScannerModal';
import { avisoFormulario, mensajeErrorGuardado } from '../../utils/avisosFormulario';
import { validarNota } from '../../utils/validacionDocumentos';

const CrearNotaSalida = ({ hangares = false }) => {
  const prefijo = hangares ? "/hangares" : "";
  const STORAGE_KEY = hangares ? "notaSalidaDraft_hangares" : "notaSalidaDraft";
  const navigate = useNavigate();
  // Referencias para hacer focus automático
  const serialInputRefs = useRef([]);
  const usuarioInputRefs = useRef([]);

  const initialItem = { unidad: '1', equipo: '', serial: '', usuario: '', sd: '' };

  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        const sanitizedItems = Array.isArray(draft.items) && draft.items.length > 0
          ? draft.items.map(item => ({ ...initialItem, ...item }))
          : [initialItem];
        return sanitizedItems;
      }
    } catch (e) {
      console.error('Error al cargar items desde localStorage:', e);
    }
    return [initialItem];
  });

  const [nota, setNota] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.nota) return draft.nota;
      }
    } catch (e) {
      console.error('Error al cargar nota desde localStorage:', e);
    }
    return {
      fecha: new Date().toISOString().split('T')[0],
      dirigidaA: 'Seguridad T4',
      tecnico: '',
      autorizanteId: null
    };
  });

  const [tecnicos, setTecnicos] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  
  const [scannerConfig, setScannerConfig] = useState({ isOpen: false, itemIndex: null, field: null });

  useEffect(() => {
    const draft = { nota, items };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }, [items, nota]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    try {
      const payloadBase64 = token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64));
      const usuarioId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
      
      if (usuarioId) {
        const parsedId = parseInt(usuarioId);
        if (!isNaN(parsedId)) setNota(prev => ({ ...prev, autorizanteId: parsedId }));
        else setErrors(prev => ({ ...prev, autorizante: 'El ID de usuario no es válido' }));
      } else setErrors(prev => ({ ...prev, autorizante: 'No se pudo identificar al usuario logueado' }));
    } catch (e) {
      console.error('Error al procesar la autenticación:', e);
      setErrors(prev => ({ ...prev, autorizante: 'Error al procesar la autenticación' }));
    }
  }, []);

  useEffect(() => {
    const cargarTecnicos = async () => {
      try {
        const usuarios = await apiGet('/api/Usuarios');
        const nombresTecnicos = [...new Set(usuarios.map(u => u.nombre))].filter(Boolean);
        setTecnicos(nombresTecnicos);
      } catch (e) {
        console.error('Error al cargar técnicos:', e);
      }
    };
    cargarTecnicos();
  }, []);

  const handleNotaChange = (field, value) => {
    setNota(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = (field === 'unidad' ? String(value) : value);
    setItems(newItems);
    
    const errorKey = `items[${index}].${field}`;
    if (errors[errorKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  };

  // FUNCIÓN DE ESCÁNER CON FOCUS AL SIGUIENTE CAMPO
  const handleScanSuccess = (textoEscaneado) => {
    const { itemIndex, field } = scannerConfig;

    if (itemIndex !== null && field !== null) {
      handleItemChange(itemIndex, field, textoEscaneado);

      setTimeout(() => {
        if (field === 'equipo') {
          serialInputRefs.current[itemIndex]?.focus(); // Salta a Serial
        } else if (field === 'serial') {
          usuarioInputRefs.current[itemIndex]?.focus(); // Salta a Usuario
        }
      }, 150);
    }
    
    setScannerConfig({ isOpen: false, itemIndex: null, field: null });
  };

  const agregarItem = () => {
    if (items.length >= 30) return;
    setItems([...items, { unidad: '1', equipo: '', serial: '', usuario: '', sd: '' }]);
    setTimeout(() => serialInputRefs.current[items.length]?.focus(), 100);
  };

  const eliminarItem = (index) => {
    if (items.length === 1) {
      setItems([initialItem]);
    } else {
      setItems(items.filter((_, i) => i !== index));
      setErrors(prev => {
        const newErrors = { ...prev };
        Object.keys(newErrors).forEach(key => {
          if (key.startsWith(`items[${index}].`)) delete newErrors[key];
        });
        return newErrors;
      });
    }
  };

  const handleSerialKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (index === items.length - 1) {
        agregarItem();
      }
    }
  };

  const guardarNota = async () => {
    if (loading) return;
    const { documento, errores } = validarNota(nota, items);
    setErrors(errores);
    if (Object.keys(errores).length) {
      await avisoFormulario('warning', 'Revisá la nota', errores.items || errores.autorizante || 'Completá los campos marcados antes de guardar.');
      return;
    }

    setLoading(true);
    try {
      const notaCreada = await apiPost(`/api${prefijo}/NotasSalida`, documento);
      localStorage.removeItem(STORAGE_KEY);
      await avisoFormulario('success', 'Nota guardada', 'La nota de salida se creó correctamente.');
      navigate(`${prefijo}/salidas/vernotasalida/${notaCreada.id}`);
    } catch (error) {
      const mensaje = mensajeErrorGuardado(error, 'No se pudo guardar la nota. Volvé a intentarlo.');
      setErrors({ general: mensaje });
      await avisoFormulario('error', 'Error al guardar', mensaje);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 font-inter">
      <style>{`
        .font-inter { font-family: 'Inter', sans-serif; }
        input[type="number"]::-webkit-inner-spin-button, 
        input[type="number"]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
      `}</style>

      {scannerConfig.isOpen && (
        <ScannerModal
          onScan={handleScanSuccess}
          onClose={() => setScannerConfig({ isOpen: false, itemIndex: null, field: null })}
        />
      )}

      <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 border-b pb-2">{hangares ? "Crear Nota de Salida Hangares" : "Crear Nota de Salida"}</h2>

      <div className="bg-white rounded-xl shadow-lg p-4 md:p-8 mb-6">
        {errors.general && <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded mb-4 flex items-start"><AlertCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />{errors.general}</div>}
        {errors.autorizante && <div className="bg-yellow-50 border-l-4 border-yellow-500 text-yellow-700 px-4 py-3 rounded mb-4 flex items-start"><AlertCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />{errors.autorizante}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha <span className="text-red-500">*</span></label>
            <input type="date" value={nota.fecha} onChange={e => handleNotaChange('fecha', e.target.value)} className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.fecha ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dirigido A <span className="text-red-500">*</span></label>
            <input type="text" value={nota.dirigidaA} onChange={e => handleNotaChange('dirigidaA', e.target.value)} className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.dirigidaA ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} />
          </div>
        </div>

        <div className="mb-8 border-t pt-6">
          <label className="block text-lg font-semibold text-gray-800 mb-2">Técnico <span className="text-red-500">*</span></label>
          <input type="text" list="tecnicosList" value={nota.tecnico} onChange={e => handleNotaChange('tecnico', e.target.value)} className={`w-full md:w-1/2 px-4 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 ${errors.tecnico ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} placeholder="Ingrese o seleccione un técnico" />
          <datalist id="tecnicosList">{tecnicos.map((n,i) => <option key={i} value={n} />)}</datalist>
          {errors.tecnico && <span className="text-red-600 text-sm mt-1 block font-medium">{errors.tecnico}</span>}
        </div>

        <div className="border-t pt-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
            <span className="mr-2 text-2xl">📦</span> Ítems de salida
          </h3>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <button type="button" onClick={agregarItem} disabled={items.length >= 30} className="flex items-center space-x-2 px-5 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:bg-blue-600 disabled:bg-gray-400 transition-colors transform hover:scale-[1.01]">
              <Plus className="w-5 h-5" />
              <span className="font-semibold">Agregar Ítem ({items.length}/30)</span>
            </button>

            <button type="button" onClick={guardarNota} disabled={loading} className="flex items-center space-x-2 px-6 py-2 bg-green-600 text-white rounded-lg shadow-xl hover:bg-green-700 disabled:bg-gray-400 transition-colors transform hover:scale-[1.01]">
              <Save className="w-5 h-5" />
              <span className="font-semibold">{loading ? 'Guardando...' : 'Guardar Nota'}</span>
            </button>
          </div>

          {errors.items && <div className="text-red-600 text-sm mb-4 bg-red-50 border-l-4 border-red-500 p-3 rounded">{errors.items}</div>}

          <div className="space-y-6">
            {items.map((item, index) => (
              <div key={index} className="border border-gray-200 rounded-xl p-4 md:p-6 bg-gray-50 relative group shadow-sm">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 items-end">
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Unidad <span className="text-red-500">*</span></label>
                    <input type="number" value={item.unidad} onChange={e => handleItemChange(index, 'unidad', e.target.value)} min="1" className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors[`items[${index}].unidad`] ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} />
                    {errors[`items[${index}].unidad`] && <span className="text-red-600 text-xs block mt-1">{errors[`items[${index}].unidad`]}</span>}
                  </div>

                  {/* CAMPO EQUIPO (Encuadrado) */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Equipo <span className="text-red-500">*</span></label>
                    <div className={`flex bg-white rounded-lg border focus-within:ring-2 overflow-hidden transition-shadow ${errors[`items[${index}].equipo`] ? 'border-red-500 focus-within:ring-red-500' : 'border-gray-300 focus-within:ring-blue-500'}`}>
                      <input 
                        type="text" 
                        value={item.equipo} 
                        onChange={e => handleItemChange(index, 'equipo', e.target.value)} 
                        className="w-full px-3 py-2 focus:outline-none bg-transparent" 
                        placeholder="Ej: Laptop" 
                      />
                      <button
                        type="button"
                        onClick={() => setScannerConfig({ isOpen: true, itemIndex: index, field: 'equipo' })}
                        className="xl:hidden flex-shrink-0 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 flex items-center justify-center transition"
                        title="Escanear Equipo"
                      >
                        <Scan className="w-5 h-5" />
                      </button>
                    </div>
                    {errors[`items[${index}].equipo`] && <span className="text-red-600 text-xs block mt-1">{errors[`items[${index}].equipo`]}</span>}
                  </div>

                  {/* CAMPO SERIAL (Encuadrado) */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Serial <span className="text-red-500">*</span></label>
                    <div className={`flex bg-white rounded-lg border focus-within:ring-2 overflow-hidden transition-shadow ${errors[`items[${index}].serial`] ? 'border-red-500 focus-within:ring-red-500' : 'border-gray-300 focus-within:ring-blue-500'}`}>
                      <input 
                        ref={el => serialInputRefs.current[index] = el} 
                        type="text" 
                        value={item.serial} 
                        onChange={e => handleItemChange(index, 'serial', e.target.value)} 
                        onKeyDown={e => handleSerialKeyDown(e, index)} 
                        className="w-full px-3 py-2 focus:outline-none bg-transparent" 
                        placeholder="Serial" 
                      />
                      <button
                        type="button"
                        onClick={() => setScannerConfig({ isOpen: true, itemIndex: index, field: 'serial' })}
                        className="xl:hidden flex-shrink-0 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 flex items-center justify-center transition"
                        title="Escanear Serial"
                      >
                        <Scan className="w-5 h-5" />
                      </button>
                    </div>
                    {errors[`items[${index}].serial`] && <span className="text-red-600 text-xs block mt-1">{errors[`items[${index}].serial`]}</span>}
                  </div>

                  {/* CAMPO USUARIO */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Usuario <span className="text-red-500">*</span></label>
                    <input 
                      ref={el => usuarioInputRefs.current[index] = el} 
                      type="text" 
                      value={item.usuario} 
                      onChange={e => handleItemChange(index, 'usuario', e.target.value)} 
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors[`items[${index}].usuario`] ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} 
                    />
                    {errors[`items[${index}].usuario`] && <span className="text-red-600 text-xs block mt-1">{errors[`items[${index}].usuario`]}</span>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">SD <span className="text-red-500">*</span></label>
                    <input type="text" value={item.sd} onChange={e => handleItemChange(index, 'sd', e.target.value)} className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors[`items[${index}].sd`] ? 'border-red-500 ring-red-500' : 'border-gray-300 ring-blue-500'}`} />
                    {errors[`items[${index}].sd`] && <span className="text-red-600 text-xs block mt-1">{errors[`items[${index}].sd`]}</span>}
                  </div>
          
                  <div className="col-span-2 sm:col-span-3 md:col-span-1">
                    <button type="button" onClick={() => eliminarItem(index)} title={`Eliminar Ítem #${index + 1}`} className="w-full p-3 bg-red-500 text-white rounded-lg shadow-md hover:bg-red-600 transition-colors flex justify-center items-center h-[42px] mt-4 md:mt-0">
                      <Trash2 className="w-5 h-5" />
                      <span className="xl:hidden ml-2 font-semibold">Eliminar Ítem</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CrearNotaSalida;