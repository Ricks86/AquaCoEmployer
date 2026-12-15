import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Waves, Mail, Lock, LogIn, Globe, AlertCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizarEmail } from '../normalizarEmail';

/**
 * VISTA: LoginView.jsx
 *
 * Pantalla de inicio de sesión para el personal de Recursos Humanos de AquaChile.
 * - Normaliza el correo electrónico ingresado usando normalizarEmail().
 * - Permite autocompletar las credenciales de demostración con un clic.
 * - Incluye acceso directo al Portal Público de Postulación (/postular).
 */
const LoginView = () => {
  const { handleLogin } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const emailLimpio = normalizarEmail(email);
    if (!emailLimpio || !password) {
      setErrorMsg('Por favor ingresa tu correo corporativo y contraseña.');
      return;
    }

    setIsLoading(true);
    const resultado = await handleLogin(emailLimpio, password);
    setIsLoading(false);

    if (resultado.ok) {
      navigate('/');
    } else {
      setErrorMsg(resultado.message || 'No fue posible iniciar sesión.');
    }
  };

  const rellenarCuentaDemo = (correoDemo = 'valeria.lagos@aquachile.com') => {
    setEmail(correoDemo);
    setPassword('aquachile123');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans text-slate-800">
      {/* Barra superior minimalista */}
      <header className="h-14 bg-[#0b1329] text-white flex items-center justify-between px-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-white w-8 h-8 rounded-md flex items-center justify-center shadow-sm">
            <Waves className="w-5 h-5 text-teal-600" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm tracking-tight flex items-center gap-1.5 text-white">
              AquaChile{' '}
              <span className="bg-teal-600 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">
                RRHH
              </span>
            </span>
            <span className="text-[10px] text-slate-400">EvalPsico Laboral</span>
          </div>
        </div>

        <Link
          to="/postular"
          className="bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Ir al Portal Público de Candidatos</span>
        </Link>
      </header>

      {/* Tarjeta central de Login */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Encabezado corporativo */}
          <div className="bg-gradient-to-br from-[#0b1329] to-[#0f172a] p-6 text-white">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-[10px] font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Acceso Interno Gestión de Personas</span>
            </div>
            <h1 className="text-xl font-extrabold">Iniciar Sesión en RRHH</h1>
            <p className="text-xs text-slate-300 mt-1">
              Ingresa tus credenciales corporativas para gestionar postulantes y evaluaciones psicolaborales.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {/* Alerta de error si falla el login */}
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3 flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Acceso rápido cuentas demo por rol */}
            <div className="bg-teal-50/70 border border-teal-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] text-teal-900">
                  <span className="font-bold block">Cuentas Demo (clave: aquachile123):</span>
                  <span className="text-teal-700">valeria.lagos@aquachile.com</span>
                </div>
                <button
                  type="button"
                  onClick={() => rellenarCuentaDemo('valeria.lagos@aquachile.com')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-semibold text-[11px] transition-colors cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Usar Demo</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-teal-200/70">
                {[
                  ['Analista', 'analista@aquachile.cl'],
                  ['Evaluador', 'valeria.lagos@aquachile.cl'],
                  ['Jefatura (Lectura)', 'jefatura@aquachile.cl'],
                ].map(([label, correo]) => (
                  <button
                    key={correo}
                    type="button"
                    onClick={() => rellenarCuentaDemo(correo)}
                    className="px-2 py-1 rounded bg-white hover:bg-teal-100 border border-teal-200 text-teal-800 text-[10px] font-semibold cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Correo Corporativo *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre.apellido@aquachile.com"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Contraseña *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs py-2.5 px-4 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>{isLoading ? 'Verificando credenciales...' : 'Ingresar al Panel RRHH'}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
              ¿Eres nuevo en el equipo de Selección?{' '}
              <Link
                to="/registro"
                className="font-bold text-teal-600 hover:text-teal-700 hover:underline"
              >
                Crear cuenta RRHH
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-3 text-center text-[11px] text-slate-400">
        AquaChile • Sistema de Evaluación Psicolaboral Conectado a Oracle Cloud DB
      </footer>
    </div>
  );
};

export default LoginView;
