import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Waves, User, Mail, Briefcase, Lock, UserPlus, Globe, AlertCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizarEmail } from '../normalizarEmail';

/**
 * VISTA: RegistroView.jsx
 *
 * Formulario de registro para nuevos integrantes del equipo de Recursos Humanos de AquaChile.
 * - Estandariza el correo electrónico mediante normalizarEmail().
 * - Valida coincidencia y longitud mínima de contraseña.
 * - Inicia sesión automáticamente tras completar el registro y redirige al Dashboard.
 */
const ROLES_RRHH = [
  'Psicólogo/a Laboral',
  'Analista de Reclutamiento y Selección',
  'Jefe/a de Selección y Desarrollo',
  'HR Business Partner (HRBP)',
  'Especialista de Clima y Cultura',
];

const RegistroView = () => {
  const { handleRegistro } = useApp();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [cargo, setCargo] = useState(ROLES_RRHH[0]);
  const [rol, setRol] = useState('EVALUADOR');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const nombreLimpio = nombre.trim();
    const emailLimpio = normalizarEmail(email);

    if (!nombreLimpio || !emailLimpio || !password) {
      setErrorMsg('Por favor completa todos los campos obligatorios.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    const resultado = await handleRegistro({
      nombre: nombreLimpio,
      email: emailLimpio,
      cargo,
      rol,
      password,
    });
    setIsSubmitting(false);

    if (resultado.ok) {
      navigate('/');
    } else {
      setErrorMsg(resultado.message || 'No se pudo registrar la cuenta.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans text-slate-800">
      {/* Barra superior */}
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

      {/* Tarjeta central de Registro */}
      <main className="flex-1 flex items-center justify-center p-4 my-4">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-br from-[#0b1329] to-[#0f172a] p-6 text-white">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-[10px] font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Registro de Evaluadores y Selección</span>
            </div>
            <h1 className="text-xl font-extrabold">Crear Cuenta en Recursos Humanos</h1>
            <p className="text-xs text-slate-300 mt-1">
              Registra tu perfil profesional para evaluar postulantes y emitir informes de idoneidad en AquaChile.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3 flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="registro-nombre"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Nombre Completo (con título si aplica) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    id="registro-nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Psic. Martín Riquelme"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="registro-email"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Correo Corporativo *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      id="registro-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="m.riquelme@aquachile.com"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="registro-cargo"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Cargo en RRHH *
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <select
                      id="registro-cargo"
                      value={cargo}
                      onChange={(e) => setCargo(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white"
                    >
                      {ROLES_RRHH.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="registro-rol"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Rol de Acceso (Permisos) *
                </label>
                <select
                  id="registro-rol"
                  value={rol}
                  onChange={(e) => setRol(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white"
                >
                  <option value="ANALISTA">Analista de Selección</option>
                  <option value="EVALUADOR">Evaluador Psicolaboral</option>
                  <option value="JEFATURA">Jefatura (Solo Lectura)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="registro-password"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Contraseña (mín. 6 caracteres) *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      id="registro-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="registro-confirm-password"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Confirmar Contraseña *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      id="registro-confirm-password"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs py-2.5 px-4 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isSubmitting ? 'Registrando cuenta...' : 'Registrarme e Ingresar'}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
              ¿Ya tienes una cuenta en Recursos Humanos?{' '}
              <Link
                to="/login"
                className="font-bold text-teal-600 hover:text-teal-700 hover:underline"
              >
                Inicia sesión aquí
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

export default RegistroView;
