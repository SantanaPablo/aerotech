import { useState } from 'react';
import { ArrowRight, CircleAlert, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import '../css/Login.css';
const API_BASE_URL = import.meta.env.VITE_API_URL;

/**
 * @typedef {Object} LoginProps
 * @property {(token: string) => void} handleAuthSuccess - Función para manejar el éxito de la autenticación y el almacenamiento del token.
 */

/**
 * @param {LoginProps} props
 * @returns {JSX.Element}
 */
export default function Login({ handleAuthSuccess }) {
    const [legajo, setLegajo] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [error, setError] = useState('');
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    /**
     * @param {React.FormEvent} e
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!legajo || !contrasena) {
            setError('Por favor, ingresa tu usuario y contraseña.');
            setIsLoading(false);
            return;
        }

        const loginUrl = `${API_BASE_URL}/api/Auth/login`;

        try {
            let response = null;
            const maxRetries = 3;
            let delay = 1000;

            for (let i = 0; i < maxRetries; i++) {
                try {
                    response = await fetch(loginUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ Legajo: legajo, Contrasena: contrasena }),
                    });
                    
                    if (response.status !== 429) {
                        break; 
                    }
                } catch (fetchError) {
                    if (i === maxRetries - 1) throw fetchError;
                }
            
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2;
            }

            if (!response || !response.ok) {
                let errorMessage = 'Error de inicio de sesión';
                
                if (response) {
                    try {
                        const errorJson = await response.json();
                        errorMessage = errorJson.message || errorMessage;
                    } catch {
                        errorMessage = response.statusText || 'Error de conexión o credenciales.';
                    }
                    
                    if (response.status === 401) {
                        errorMessage = 'Usuario o contraseña incorrectos.';
                    }
                }

                throw new Error(errorMessage);
            }

            const data = await response.json();
            
            if (data.token) {
                // Eliminamos localStorage.setItem("userRol", data.rol); <-- ¡Seguridad aumentada!
                handleAuthSuccess(data.token); 
                
            } else {
                throw new Error('Inicio de sesión exitoso, pero el token de autenticación está ausente.');
            }

        } catch (err) {
            console.error('Login error:', err);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const togglePasswordVisibility = () => {
        setIsPasswordVisible(prev => !prev);
    };

    return (
        <main className="aerotech-login">
            <div className="aerotech-login__card">
                <div className="aerotech-login__brand">
                    <div className="aerotech-login__brand-content">
                        <img src="/aerotech.png" alt="Aerotech" width="2752" height="1536" />
                        <p>Gestión técnica</p>
                    </div>
                </div>

                <section className="aerotech-login__panel" aria-labelledby="login-title">
                    <header>
                        <h1 id="login-title">Iniciar sesión</h1>
                        <p>Ingresá con tu legajo y contraseña.</p>
                    </header>

                    <form onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
                        {error && (
                            <div className="aerotech-login__error" role="alert">
                                <CircleAlert size={18} aria-hidden="true" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="aerotech-login__field">
                            <label htmlFor="legajo">Legajo</label>
                            <div className="aerotech-login__input">
                                <User size={19} aria-hidden="true" />
                                <input
                                    type="text"
                                    id="legajo"
                                    name="legajo"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    value={legajo}
                                    onChange={(event) => setLegajo(event.target.value)}
                                    required
                                    disabled={isLoading}
                                />
                            </div>
                        </div>

                        <div className="aerotech-login__field">
                            <label htmlFor="contrasena">Contraseña</label>
                            <div className="aerotech-login__input">
                                <Lock size={19} aria-hidden="true" />
                                <input
                                    type={isPasswordVisible ? 'text' : 'password'}
                                    id="contrasena"
                                    name="contrasena"
                                    autoComplete="current-password"
                                    value={contrasena}
                                    onChange={(event) => setContrasena(event.target.value)}
                                    required
                                    disabled={isLoading}
                                />
                                <button
                                    type="button"
                                    className="aerotech-login__toggle"
                                    onClick={togglePasswordVisibility}
                                    disabled={isLoading}
                                    aria-label={isPasswordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                    aria-controls="contrasena"
                                >
                                    {isPasswordVisible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="aerotech-login__submit" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 size={19} className="aerotech-login__spinner" aria-hidden="true" />
                                    Ingresando…
                                </>
                            ) : (
                                <>
                                    Ingresar
                                    <ArrowRight size={19} aria-hidden="true" />
                                </>
                            )}
                        </button>
                    </form>
                </section>
            </div>
        </main>
    );
}
