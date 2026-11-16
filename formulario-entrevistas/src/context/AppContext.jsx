import React, { createContext, useContext, useState, useEffect } from 'react';
import { normalizarEmail } from '../normalizarEmail';

/**
 * CONTEXTO GLOBAL DE LA APLICACIÓN (AppContext.jsx)
 * 
 * En React, el Contexto permite compartir datos entre muchos componentes sin tener
 * que pasar 'props' manualmente nivel por nivel (evita el "prop drilling").
 */

// 1. Crear el objeto Contexto
const AppContext = createContext();

// Determina si estamos en desarrollo (Vite en puerto 5173 -> apunta a 8080)
// o en producción (Spring Boot en puerto 8080 -> usa rutas relativas '').
const API_BASE =
  window.location.protocol.startsWith('http') && window.location.port === '8080'
    ? ''
    : 'http://localhost:8080';

const STORAGE_USER_KEY = 'aquachile_usuario_rrhh';
const STORAGE_LOCAL_USERS_KEY = 'aquachile_usuarios_locales';

const DEFAULT_USUARIOS_LOCALES = [
  {
    id: 1,
    nombre: 'Psic. Valeria Lagos',
    email: 'valeria.lagos@aquachile.com',
    cargo: 'Psicóloga Laboral',
    password: 'aquachile123',
  },
];

const obtenerUsuariosLocales = () => {
  try {
    const raw = localStorage.getItem(STORAGE_LOCAL_USERS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_LOCAL_USERS_KEY, JSON.stringify(DEFAULT_USUARIOS_LOCALES));
      return DEFAULT_USUARIOS_LOCALES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_USUARIOS_LOCALES;
  } catch {
    return DEFAULT_USUARIOS_LOCALES;
  }
};

const obtenerSesionGuardada = () => {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Datos semilla iniciales de respuestas evaluadas para garantizar que las vistas
 * de resultados (/entrevistados y /detalle-entrevista) muestren información rica y consistente.
 */
const SEED_RESPUESTAS = {
  'SOL-3': [
    {
      id: 'resp-seed-1',
      textoPregunta: '¿Qué metodología utilizas para diagnosticar focos de desgaste o desmotivación en faenas operativas?',
      transcripcionFragmento:
        'Aplico encuestas de pulso semanales breves de 3 preguntas, complementadas con reuniones uno a uno quincenales en terreno con los jefes de turno para detectar roces tempranos.',
      puntaje: 0.95,
      observaciones: 'Excelente enfoque cuantitativo y cualitativo. Alta empatía con operarios en turnos rotativos.',
    },
    {
      id: 'resp-seed-2',
      textoPregunta: '¿Podrías relatar una situación donde tuviste que alcanzar un objetivo crítico bajo alta presión?',
      transcripcionFragmento:
        'Durante una huelga de transporte que retrasó el traslado de personal, reorganicé los turnos con los supervisores asegurando alimentación y descanso digno sin paralizar la planta de procesos.',
      puntaje: 0.90,
      observaciones: 'Capacidad de resolución pacífica y madurez ante situaciones imprevistas de alta tensión.',
    },
  ],
  'SOL-1': [
    {
      id: 'resp-seed-3',
      textoPregunta: '¿Cómo estructuras la arquitectura de una aplicación desacoplada (Spring Boot + React)?',
      transcripcionFragmento:
        'Separando estrictamente las entidades de base de datos de los DTOs de transferencia para evitar exponer el modelo interno. En React utilizo Context API o Zustand para evitar prop drilling y consumo con Axios o Fetch nativo.',
      puntaje: 0.88,
      observaciones: 'Sólida base técnica en desarrollo full stack y buenas prácticas de desacoplamiento.',
    },
  ],
};

/**
 * Proveedor del Contexto: envuelve a los componentes hijos y les da acceso al estado.
 */
export const AppProvider = ({ children }) => {
  // --- ESTADO DE AUTENTICACIÓN RRHH ---
  const [usuarioActual, setUsuarioActual] = useState(obtenerSesionGuardada);

  // --- ESTADOS GLOBALES ---
  const [postulantes, setPostulantes] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [selectedSolicitudId, setSelectedSolicitudId] = useState(null);
  const [postulanteActivoId, setPostulanteActivoId] = useState(null);
  const [respuestasPorEntrevista, setRespuestasPorEntrevista] = useState(SEED_RESPUESTAS);
  const [transcripcionesPorEntrevista, setTranscripcionesPorEntrevista] = useState({
    'SOL-3': 'Transcripción completa sesión con Fernanda Tapia Herrera...\nEvaluación finalizada con 92.5% de cumplimiento.',
  });
  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    checking: true,
    message: 'Conectando con Backend...',
  });

  const guardarSesionUsuario = (usuario) => {
    const datosPublicos = {
      id: usuario.id || Date.now(),
      nombre: usuario.nombre,
      email: normalizarEmail(usuario.email),
      cargo: usuario.cargo || 'Recursos Humanos',
    };
    setUsuarioActual(datosPublicos);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(datosPublicos));
    return datosPublicos;
  };

  /**
   * Inicia sesión validando contra el Backend Spring Boot o contra el respaldo local si está desconectado.
   */
  const handleLogin = async (emailInput, passwordInput) => {
    const emailLimpio = normalizarEmail(emailInput);

    try {
      const respuesta = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailLimpio,
          password: passwordInput,
        }),
      });

      if (respuesta.ok) {
        const usuario = await respuesta.json();
        const sesion = guardarSesionUsuario(usuario);
        return { ok: true, usuario: sesion };
      }

      const errorData = await respuesta.json().catch(() => ({}));
      return {
        ok: false,
        message: errorData.message || 'Correo electrónico o contraseña incorrectos.',
      };
    } catch {
      // Fallback local si el servidor Spring Boot no está en ejecución
      const usuariosLocales = obtenerUsuariosLocales();
      const encontrado = usuariosLocales.find(
        (u) => normalizarEmail(u.email) === emailLimpio && u.password === passwordInput
      );

      if (encontrado) {
        const sesion = guardarSesionUsuario(encontrado);
        return { ok: true, usuario: sesion };
      }

      return {
        ok: false,
        message: 'Correo electrónico o contraseña incorrectos.',
      };
    }
  };

  /**
   * Registra un nuevo profesional de RRHH en el Backend Spring Boot y en el respaldo local.
   */
  const handleRegistro = async ({ nombre, email, cargo, password }) => {
    const emailLimpio = normalizarEmail(email);
    const nombreLimpio = (nombre || '').trim();
    const cargoLimpio = (cargo || 'Psicólogo/a Laboral').trim();

    try {
      const respuesta = await fetch(`${API_BASE}/api/auth/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreLimpio,
          email: emailLimpio,
          cargo: cargoLimpio,
          password,
        }),
      });

      if (respuesta.ok) {
        const nuevoUsuario = await respuesta.json();
        const listaLocal = obtenerUsuariosLocales();
        const sinDuplicado = listaLocal.filter((u) => normalizarEmail(u.email) !== emailLimpio);
        localStorage.setItem(
          STORAGE_LOCAL_USERS_KEY,
          JSON.stringify([...sinDuplicado, { ...nuevoUsuario, password }])
        );

        const sesion = guardarSesionUsuario(nuevoUsuario);
        return { ok: true, usuario: sesion };
      }

      const errorData = await respuesta.json().catch(() => ({}));
      return {
        ok: false,
        message: errorData.message || 'No se pudo completar el registro.',
      };
    } catch {
      // Fallback local cuando el backend está desconectado
      const usuariosLocales = obtenerUsuariosLocales();
      const yaExiste = usuariosLocales.some((u) => normalizarEmail(u.email) === emailLimpio);

      if (yaExiste) {
        return {
          ok: false,
          message: 'Ya existe una cuenta registrada con este correo electrónico.',
        };
      }

      const nuevoUsuarioLocal = {
        id: Date.now(),
        nombre: nombreLimpio,
        email: emailLimpio,
        cargo: cargoLimpio,
        password,
      };

      localStorage.setItem(
        STORAGE_LOCAL_USERS_KEY,
        JSON.stringify([...usuariosLocales, nuevoUsuarioLocal])
      );

      const sesion = guardarSesionUsuario(nuevoUsuarioLocal);
      return { ok: true, usuario: sesion };
    }
  };

  /**
   * Cierra la sesión activa de Recursos Humanos.
   */
  const handleLogout = () => {
    setUsuarioActual(null);
    localStorage.removeItem(STORAGE_USER_KEY);
  };

  /**
   * Carga los postulantes y solicitudes desde la base de datos de Oracle vía Spring Boot.
   */
  const fetchBackendData = async () => {
    setBackendStatus((prev) => ({ ...prev, checking: true, message: 'Conectando...' }));

    try {
      const [resPostulantes, resSolicitudes] = await Promise.all([
        fetch(`${API_BASE}/api/postulantes`),
        fetch(`${API_BASE}/api/solicitudes`),
      ]);

      if (!resPostulantes.ok || !resSolicitudes.ok) {
        throw new Error('Respuesta no satisfactoria del servidor');
      }

      const dataPostulantes = await resPostulantes.json();
      const dataSolicitudes = await resSolicitudes.json();

      setPostulantes(Array.isArray(dataPostulantes) ? dataPostulantes : []);
      setSolicitudes(Array.isArray(dataSolicitudes) ? dataSolicitudes : []);

      // Si hay solicitudes, dejamos la primera seleccionada por defecto
      if (Array.isArray(dataSolicitudes) && dataSolicitudes.length > 0) {
        setSelectedSolicitudId((actual) => actual || dataSolicitudes[0].id);
      }

      // Si hay postulantes, dejamos el primero como postulante activo para la entrevista
      if (Array.isArray(dataPostulantes) && dataPostulantes.length > 0) {
        setPostulanteActivoId((actual) => actual || dataPostulantes[0].id);
      }

      setBackendStatus({
        connected: true,
        checking: false,
        message: 'Backend Conectado (Oracle DB)',
      });
    } catch (error) {
      console.error('Error al conectar con backend:', error);
      setBackendStatus({
        connected: false,
        checking: false,
        message: 'Sin conexión con Backend',
      });
    }
  };

  useEffect(() => {
    fetchBackendData();
  }, []);

  /**
   * Descarga o abre el archivo de currículum vitae de un postulante.
   */
  const handleDescargarCv = (postulanteId) => {
    const url = `${API_BASE}/api/postulantes/${postulanteId}/cv`;
    window.open(url, '_blank');
  };

  /**
   * Crea una nueva solicitud de evaluación psicológica y la guarda en la BD.
   */
  const handleCreateSolicitud = async (datos) => {
    try {
      const respuesta = await fetch(`${API_BASE}/api/solicitudes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postulanteId: Number(datos.postulanteId),
          fecha: datos.fecha,
          responsable: datos.responsable,
          observaciones: datos.observaciones,
        }),
      });

      if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al crear la solicitud`);
      }

      const nuevaSol = await respuesta.json();
      setSolicitudes((prev) => [nuevaSol, ...prev]);
      alert('¡Solicitud creada y guardada exitosamente en la base de datos!');
      return true;
    } catch (error) {
      console.error('Error al crear solicitud:', error);
      alert('Error: No se pudo guardar la solicitud en la base de datos.');
      return false;
    }
  };

  /**
   * Actualiza el dictamen, notas y checklist de evaluación en la BD.
   */
  const handleSaveEvaluacion = async (solicitudId, datosEvaluacion) => {
    try {
      const respuesta = await fetch(`${API_BASE}/api/solicitudes/${solicitudId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosEvaluacion),
      });

      if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al guardar evaluación`);
      }

      const solicitudActualizada = await respuesta.json();

      setSolicitudes((prev) =>
        prev.map((item) =>
          String(item.id) === String(solicitudId) ? { ...item, ...solicitudActualizada } : item
        )
      );

      alert('¡Evaluación y estado actualizados correctamente en la base de datos!');
      return true;
    } catch (error) {
      console.error('Error al actualizar evaluación:', error);
      alert('Error: No se pudo actualizar la evaluación en la base de datos.');
      return false;
    }
  };

  /**
   * Registra una postulación desde el portal público con datos y archivo de CV.
   */
  const handlePortalPostulacion = async (datosCandidato) => {
    const formData = new FormData();
    formData.append('nombre', datosCandidato.nombre);
    formData.append('email', normalizarEmail(datosCandidato.email));
    formData.append('tel', datosCandidato.tel);
    formData.append('cargo', datosCandidato.cargo);
    formData.append('familia', datosCandidato.familia);
    formData.append('observaciones', datosCandidato.observaciones);

    if (datosCandidato.file) {
      formData.append('cv', datosCandidato.file);
    }

    try {
      const respuesta = await fetch(`${API_BASE}/api/postulantes`, {
        method: 'POST',
        body: formData,
      });

      if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al registrar postulante`);
      }

      const nuevoPostulante = await respuesta.json();
      setPostulantes((prev) => [nuevoPostulante, ...prev]);
      alert('¡Postulación enviada con éxito! Registrada en la base de datos de Oracle.');
      return true;
    } catch (error) {
      console.error('Error al enviar postulación:', error);
      alert('Error: No se pudo registrar la postulación en el servidor.');
      return false;
    }
  };

  /**
   * Registra y evalúa una pregunta de entrevista en el backend y actualiza el estado local en memoria.
   */
  const handleSubirRespuestaEntrevista = async ({
    entrevistaId,
    textoPregunta,
    transcripcionFragmento,
    puntaje,
    observaciones,
    postulanteId,
  }) => {
    const claveEntrevista = String(entrevistaId).startsWith('SOL-')
      ? String(entrevistaId)
      : `SOL-${entrevistaId}`;

    // Objeto local de respuesta
    const nuevaRespuesta = {
      id: `resp-${Date.now()}`,
      textoPregunta,
      transcripcionFragmento,
      puntaje: Number(puntaje),
      observaciones,
    };

    // Actualizamos respuestas en memoria inmediatamente
    const respuestasActuales = respuestasPorEntrevista[claveEntrevista] || [];
    const actualizadas = [...respuestasActuales, nuevaRespuesta];

    // Calculamos el promedio acumulado
    const suma = actualizadas.reduce((acc, curr) => acc + (curr.puntaje || 0), 0);
    const nuevoPromedio = actualizadas.length > 0 ? Math.round((suma / actualizadas.length) * 100) / 100 : 0;

    setRespuestasPorEntrevista((prev) => ({
      ...prev,
      [claveEntrevista]: actualizadas,
    }));

    // Actualizamos la solicitud correspondiente con el nuevo promedio y estado "En proceso"
    setSolicitudes((prev) =>
      prev.map((sol) => {
        if (String(sol.id) === claveEntrevista || String(sol.postulanteId) === String(postulanteId)) {
          return {
            ...sol,
            estado: 'En proceso',
            puntajePromedio: nuevoPromedio,
          };
        }
        return sol;
      })
    );

    // Intentamos persistir en el backend Spring Boot
    try {
      const resp = await fetch(`${API_BASE}/api/entrevistas/${entrevistaId}/respuestas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          textoPregunta,
          transcripcionFragmento,
          puntaje: Number(puntaje),
          observaciones,
        }),
      });

      if (resp.ok) {
        const respuestaGuardada = await resp.json();
        console.log('Respuesta guardada con éxito en Oracle DB:', respuestaGuardada);
      }
    } catch (err) {
      console.warn('Backend no disponible para registrar respuesta, se mantiene en memoria local:', err);
    }

    return true;
  };

  /**
   * Guarda o actualiza la transcripción completa de la entrevista.
   */
  const handleGuardarTranscripcionCompleta = async (entrevistaId, textoCompleto) => {
    const claveEntrevista = String(entrevistaId).startsWith('SOL-')
      ? String(entrevistaId)
      : `SOL-${entrevistaId}`;

    setTranscripcionesPorEntrevista((prev) => ({
      ...prev,
      [claveEntrevista]: textoCompleto,
    }));

    try {
      await fetch(`${API_BASE}/api/entrevistas/${entrevistaId}/transcripcion`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcripcionCompleta: textoCompleto }),
      });
    } catch (err) {
      console.warn('No se pudo sincronizar la transcripción en backend:', err);
    }
  };

  // Valores y funciones compartidos mediante el Provider
  const valorCompartido = {
    usuarioActual,
    handleLogin,
    handleRegistro,
    handleLogout,
    postulantes,
    solicitudes,
    selectedSolicitudId,
    setSelectedSolicitudId,
    postulanteActivoId,
    setPostulanteActivoId,
    respuestasPorEntrevista,
    transcripcionesPorEntrevista,
    backendStatus,
    fetchBackendData,
    handleDescargarCv,
    handleCreateSolicitud,
    handleSaveEvaluacion,
    handlePortalPostulacion,
    handleSubirRespuestaEntrevista,
    handleGuardarTranscripcionCompleta,
  };

  return <AppContext.Provider value={valorCompartido}>{children}</AppContext.Provider>;
};

/**
 * Hook personalizado (Custom Hook) para consumir el contexto fácilmente.
 */
export const useApp = () => {
  const contexto = useContext(AppContext);
  if (!contexto) {
    throw new Error('useApp debe ser utilizado dentro de un <AppProvider>');
  }
  return contexto;
};
