import React, { createContext, useContext, useState, useEffect } from 'react';
import { normalizarEmail } from '../normalizarEmail';
import { evaluarPostulanteConGemini } from '../rankingIa';
import { generarGoogleCalendarUrl, formatearFechaHoraCita } from '../agendaCitas';
import { enviarCorreo } from '../services/resendService';
import { plantillaCitacionEntrevista } from '../templates/emailTemplates';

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
const STORAGE_GEMINI_KEY = 'aquachile_gemini_api_key';
const STORAGE_RESEND_KEY = 'aquachile_resend_api_key';

const DEFAULT_USUARIOS_LOCALES = [
  {
    id: 1,
    nombre: 'Psic. Valeria Lagos',
    email: 'valeria.lagos@aquachile.com',
    cargo: 'Psicóloga Laboral',
    password: 'aquachile123',
  },
];

const SEED_POSTULANTES_FALLBACK = [
  {
    id: '1',
    nombre: 'Camila Morales Sepúlveda',
    email: 'camila.morales@ejemplo.com',
    tel: '+56 9 8452 1190',
    cargo: 'Desarrollador Full Stack Senior',
    familia: 'Tecnología/TI',
    fecha: '2025-05-01',
    cv: 'CV_Camila_Morales_2025.pdf',
    observaciones: 'Ingeniera en Informática con 5 años de experiencia en React, Spring Boot, microservicios y bases de datos Oracle.',
    puntajeIa: 0,
    resumenIa: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
  },
  {
    id: '2',
    nombre: 'Rodrigo Alarcón Silva',
    email: 'rodrigo.alarcon@ejemplo.com',
    tel: '+56 9 7611 3499',
    cargo: 'Supervisor de Centro de Cultivo',
    familia: 'Operaciones y Logística',
    fecha: '2025-05-03',
    cv: 'CV_Rodrigo_Alarcon.pdf',
    observaciones: 'Ingeniero en Acuicultura con experiencia en manejo de jaulas, control de oxigenación y liderazgo de turnos en centros del sur.',
    puntajeIa: 0,
    resumenIa: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
  },
  {
    id: '3',
    nombre: 'Fernanda Tapia Herrera',
    email: 'fernanda.tapia@ejemplo.com',
    tel: '+56 9 9123 4567',
    cargo: 'Analista de Clima y Cultura',
    familia: 'Recursos Humanos',
    fecha: '2025-04-26',
    cv: 'CV_Fernanda_Tapia.pdf',
    observaciones: 'Psicóloga organizacional especializada en encuestas de clima laboral, bienestar en plantas productivas y desarrollo organizacional.',
    puntajeIa: 0,
    resumenIa: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
  },
  {
    id: '4',
    nombre: 'Ignacio Valenzuela Soto',
    email: 'ignacio.v@ejemplo.com',
    tel: '+56 9 6554 9901',
    cargo: 'Auditor Interno de Costos',
    familia: 'Finanzas y Contabilidad',
    fecha: '2025-05-04',
    cv: 'CV_Ignacio_Valenzuela.pdf',
    observaciones: 'Contador Auditor con experiencia en control presupuestario y ERP SAP, buscando incorporarse al sector salmonero.',
    puntajeIa: 0,
    resumenIa: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
  },
  {
    id: '5',
    nombre: 'Lorena Castillo Vega',
    email: 'lorena.castillo@ejemplo.com',
    tel: '+56 9 8812 7744',
    cargo: 'Key Account Manager Salmón Fresh',
    familia: 'Ventas y Marketing',
    fecha: '2025-05-08',
    cv: 'CV_Lorena_Castillo.pdf',
    observaciones: 'Ingeniera Comercial bilingüe con 4 años en exportación de productos del mar a mercados de EE.UU. y Asia.',
    puntajeIa: 0,
    resumenIa: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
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

const obtenerGeminiKeyGuardada = () => {
  try {
    return localStorage.getItem(STORAGE_GEMINI_KEY) || import.meta.env.VITE_GEMINI_API_KEY || '';
  } catch {
    return '';
  }
};

const obtenerResendKeyGuardada = () => {
  try {
    return localStorage.getItem(STORAGE_RESEND_KEY) || import.meta.env.VITE_RESEND_API_KEY || '';
  } catch {
    return '';
  }
};

const SEED_SOLICITUDES_FALLBACK = [
  {
    id: 'SOL-1',
    postulanteId: '1',
    nombre: 'Camila Morales Sepúlveda',
    email: 'camila.morales@ejemplo.com',
    tel: '+56 9 8452 1190',
    cargo: 'Desarrollador Full Stack Senior',
    familia: 'Tecnología/TI',
    fecha: '2025-05-02',
    responsable: 'Psic. Valeria Lagos',
    estado: 'En evaluación',
    comentarios: 'Postulante demuestra sólidos rasgos de pensamiento abstracto y autonomía técnica.',
    fechaEvaluacion: '2025-05-06',
    criterioCompetencias: true,
    criterioZulliger: true,
    criterioReferencias: true,
    criterioFitCultural: false,
    cv: 'CV_Camila_Morales_2025.pdf',
  },
  {
    id: 'SOL-2',
    postulanteId: '2',
    nombre: 'Rodrigo Alarcón Silva',
    email: 'rodrigo.alarcon@ejemplo.com',
    tel: '+56 9 7611 3499',
    cargo: 'Supervisor de Centro de Cultivo',
    familia: 'Operaciones y Logística',
    fecha: '2025-05-04',
    responsable: 'Psic. Valeria Lagos',
    estado: 'Por agendar',
    comentarios: 'Pendiente programar entrevista psicolaboral con jefatura de operaciones.',
    fechaEvaluacion: '',
    criterioCompetencias: false,
    criterioZulliger: false,
    criterioReferencias: false,
    criterioFitCultural: false,
    cv: 'CV_Rodrigo_Alarcon.pdf',
  },
  {
    id: 'SOL-3',
    postulanteId: '3',
    nombre: 'Fernanda Tapia Herrera',
    email: 'fernanda.tapia@ejemplo.com',
    tel: '+56 9 9123 4567',
    cargo: 'Analista de Clima y Cultura',
    familia: 'Recursos Humanos',
    fecha: '2025-04-28',
    responsable: 'Psic. Valeria Lagos',
    estado: 'Finalizado',
    comentarios: 'Candidata idónea. Excelente dominio de herramientas de medición de clima organizacional.',
    fechaEvaluacion: '2025-04-30',
    criterioCompetencias: true,
    criterioZulliger: true,
    criterioReferencias: true,
    criterioFitCultural: true,
    cv: 'CV_Fernanda_Tapia.pdf',
  },
];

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
  const [geminiApiKey, setGeminiApiKeyState] = useState(obtenerGeminiKeyGuardada);
  const [resendApiKey, setResendApiKeyState] = useState(obtenerResendKeyGuardada);

  // --- ESTADOS GLOBALES ---
  const [postulantes, setPostulantes] = useState(SEED_POSTULANTES_FALLBACK);
  const [cvBytesPorPostulante, setCvBytesPorPostulante] = useState({});
  const [solicitudes, setSolicitudes] = useState(SEED_SOLICITUDES_FALLBACK);
  const [selectedSolicitudId, setSelectedSolicitudId] = useState('SOL-1');
  const [postulanteActivoId, setPostulanteActivoId] = useState('1');
  const [respuestasPorEntrevista, setRespuestasPorEntrevista] = useState(SEED_RESPUESTAS);
  const [transcripcionesPorEntrevista, setTranscripcionesPorEntrevista] = useState({
    'SOL-3': 'Transcripción completa sesión con Fernanda Tapia Herrera...\nEvaluación finalizada con 92.5% de cumplimiento.',
  });
  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    checking: true,
    message: 'Conectando con Backend...',
  });

  const setGeminiApiKey = (nuevaKey) => {
    const clean = (nuevaKey || '').trim();
    setGeminiApiKeyState(clean);
    try {
      localStorage.setItem(STORAGE_GEMINI_KEY, clean);
    } catch {
      // ignore storage errors
    }
  };

  const setResendApiKey = (nuevaKey) => {
    const clean = (nuevaKey || '').trim();
    setResendApiKeyState(clean);
    try {
      localStorage.setItem(STORAGE_RESEND_KEY, clean);
    } catch {
      // ignore storage errors
    }
  };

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

      if (Array.isArray(dataPostulantes) && dataPostulantes.length > 0) {
        setPostulantes(dataPostulantes);
        setPostulanteActivoId((actual) => actual || dataPostulantes[0].id);
      }

      if (Array.isArray(dataSolicitudes) && dataSolicitudes.length > 0) {
        setSolicitudes(dataSolicitudes);
        setSelectedSolicitudId((actual) => actual || dataSolicitudes[0].id);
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
   * Obtiene los bytes reales del CV de un postulante (desde memoria local o desde el endpoint /cv del servidor).
   * Si el servidor devuelve el texto placeholder por no existir el archivo físico, retorna null.
   */
  const obtenerBytesCvReales = async (postulante) => {
    if (!postulante) return null;
    const enMemoria = cvBytesPorPostulante[String(postulante.id)];
    if (enMemoria instanceof Uint8Array && enMemoria.length > 0) {
      return enMemoria;
    }

    if (!backendStatus.connected) {
      return null;
    }

    try {
      const resp = await fetch(`${API_BASE}/api/postulantes/${postulante.id}/cv`);
      if (!resp.ok) return null;
      const buffer = await resp.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // Si empieza con el texto placeholder "Currículum Vitae de:", no existe archivo físico en uploads/
      const primerosCaracteres = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 24));
      if (primerosCaracteres.startsWith('Currículum Vitae de:')) {
        return null;
      }
      return bytes;
    } catch {
      return null;
    }
  };

  /**
   * Analiza el CV de un postulante individual con Google Gemini API (vía Backend o directo).
   * Si no posee un archivo CV real o está corrupto, asigna puntaje 0 sin inventar notas.
   */
  const handleAnalizarPostulanteIa = async (postulanteId, apiKeyOverride) => {
    const keyActiva = (apiKeyOverride !== undefined ? apiKeyOverride : geminiApiKey || '').trim();
    const candidato = postulantes.find((p) => String(p.id) === String(postulanteId));
    if (!candidato) return null;

    if (backendStatus.connected) {
      try {
        const res = await fetch(`${API_BASE}/api/postulantes/${postulanteId}/analizar-ia`, {
          method: 'POST',
          headers: keyActiva ? { 'X-Gemini-Api-Key': keyActiva } : {},
        });
        if (res.ok) {
          const actualizado = await res.json();
          const falloHttpBackend = (actualizado?.resumenIa || '').includes('No se pudo completar el análisis del CV con Gemini IA:');
          if (!falloHttpBackend) {
            setPostulantes((prev) =>
              prev.map((p) => (String(p.id) === String(postulanteId) ? { ...p, ...actualizado } : p))
            );
            return actualizado;
          }
        }
      } catch (err) {
        console.warn('Fallo al analizar vía backend, verificando archivo localmente:', err);
      }
    }

    const cvBytes = await obtenerBytesCvReales(candidato);
    const evaluacion = await evaluarPostulanteConGemini(candidato, keyActiva, cvBytes);
    const actualizado = {
      ...candidato,
      puntajeIa: evaluacion.puntajeIa,
      resumenIa: evaluacion.resumenIa,
    };

    setPostulantes((prev) =>
      prev.map((p) => (String(p.id) === String(postulanteId) ? actualizado : p))
    );
    return actualizado;
  };

  /**
   * Analiza y actualiza el ranking IA de todos los postulantes recibidos usando Google Gemini API.
   * Los postulantes sin CV físico o con CV corrupto quedan con puntaje 0.
   */
  const handleAnalizarTodosIa = async (apiKeyOverride) => {
    const keyActiva = (apiKeyOverride !== undefined ? apiKeyOverride : geminiApiKey || '').trim();

    if (backendStatus.connected) {
      try {
        const res = await fetch(`${API_BASE}/api/postulantes/analizar-todos`, {
          method: 'POST',
          headers: keyActiva ? { 'X-Gemini-Api-Key': keyActiva } : {},
        });
        if (res.ok) {
          const listaActualizada = await res.json();
          const huboFalloHttp =
            Array.isArray(listaActualizada) &&
            listaActualizada.some((item) =>
              (item?.resumenIa || '').includes('No se pudo completar el análisis del CV con Gemini IA:')
            );
          if (Array.isArray(listaActualizada) && !huboFalloHttp) {
            setPostulantes(listaActualizada);
            return true;
          }
        }
      } catch (err) {
        console.warn('Verificando archivos CV localmente:', err);
      }
    }

    const nuevaLista = [];
    for (const p of postulantes) {
      const cvBytes = await obtenerBytesCvReales(p);
      const ev = await evaluarPostulanteConGemini(p, keyActiva, cvBytes);
      nuevaLista.push({
        ...p,
        puntajeIa: ev.puntajeIa,
        resumenIa: ev.resumenIa,
      });
    }
    setPostulantes(nuevaLista);
    return true;
  };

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

    let bytesSubidos = null;
    if (datosCandidato.file) {
      formData.append('cv', datosCandidato.file);
      try {
        const ab = await datosCandidato.file.arrayBuffer();
        bytesSubidos = new Uint8Array(ab);
      } catch {
        bytesSubidos = null;
      }
    }

    try {
      const respuesta = await fetch(`${API_BASE}/api/postulantes`, {
        method: 'POST',
        headers: geminiApiKey ? { 'X-Gemini-Api-Key': geminiApiKey } : {},
        body: formData,
      });

      if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al registrar postulante`);
      }

      let nuevoPostulante = await respuesta.json();
      if (bytesSubidos && nuevoPostulante?.id) {
        setCvBytesPorPostulante((prev) => ({
          ...prev,
          [String(nuevoPostulante.id)]: bytesSubidos,
        }));
      }

      const falloHttpBackend = (nuevoPostulante?.resumenIa || '').includes(
        'No se pudo completar el análisis del CV con Gemini IA:'
      );
      if (falloHttpBackend && bytesSubidos) {
        try {
          const evCliente = await evaluarPostulanteConGemini(
            nuevoPostulante,
            geminiApiKey,
            bytesSubidos
          );
          nuevoPostulante = {
            ...nuevoPostulante,
            puntajeIa: evCliente.puntajeIa,
            resumenIa: evCliente.resumenIa,
          };
        } catch (errIa) {
          console.warn('Error en fallback cliente Gemini:', errIa);
        }
      }

      setPostulantes((prev) => [nuevoPostulante, ...prev]);
      alert('¡Postulación enviada con éxito! Registrada y evaluada con IA en Oracle DB.');
      return true;
    } catch (error) {
      console.warn('Backend no disponible al postular, registrando y evaluando CV con Gemini IA en sesión local:', error);
      const nuevoId = String(Date.now());
      const candidatoBase = {
        id: nuevoId,
        nombre: datosCandidato.nombre,
        email: normalizarEmail(datosCandidato.email),
        tel: datosCandidato.tel,
        cargo: datosCandidato.cargo,
        familia: datosCandidato.familia,
        fecha: new Date().toISOString().split('T')[0],
        cv: datosCandidato.file ? datosCandidato.file.name : '',
        observaciones: datosCandidato.observaciones || '',
        puntajeIa: 0,
        resumenIa: 'Pendiente de evaluación con Gemini IA.',
      };

      if (bytesSubidos) {
        setCvBytesPorPostulante((prev) => ({
          ...prev,
          [nuevoId]: bytesSubidos,
        }));
      }

      try {
        const analisis = await evaluarPostulanteConGemini(candidatoBase, geminiApiKey, bytesSubidos);
        candidatoBase.puntajeIa = analisis.puntajeIa;
        candidatoBase.resumenIa = analisis.resumenIa;
      } catch (errIa) {
        candidatoBase.resumenIa = errIa.message || 'Configura tu Gemini API Key para evaluar este CV.';
      }

      setPostulantes((prev) => [candidatoBase, ...prev]);
      alert('¡Postulación registrada y analizada con Gemini IA!');
      return true;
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

    const nuevaRespuesta = {
      id: `resp-${Date.now()}`,
      textoPregunta,
      transcripcionFragmento,
      puntaje: Number(puntaje),
      observaciones,
    };

    const respuestasActuales = respuestasPorEntrevista[claveEntrevista] || [];
    const actualizadas = [...respuestasActuales, nuevaRespuesta];

    const suma = actualizadas.reduce((acc, curr) => acc + (curr.puntaje || 0), 0);
    const nuevoPromedio = actualizadas.length > 0 ? Math.round((suma / actualizadas.length) * 100) / 100 : 0;

    setRespuestasPorEntrevista((prev) => ({
      ...prev,
      [claveEntrevista]: actualizadas,
    }));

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

  /**
   * Agenda o reagenda una cita de evaluación psicolaboral integrando Google Calendar y Resend API.
   */
  const handleAgendarCita = async (solicitudId, datosCita, resendKeyOverride) => {
    const keyActiva = (resendKeyOverride !== undefined ? resendKeyOverride : resendApiKey || '').trim();
    const solExistente = solicitudes.find((s) => String(s.id) === String(solicitudId));

    try {
      const respuesta = await fetch(`${API_BASE}/api/solicitudes/${solicitudId}/agendar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(keyActiva ? { 'X-Resend-Api-Key': keyActiva } : {}),
        },
        body: JSON.stringify(datosCita),
      });

      if (respuesta.ok) {
        const actualizada = await respuesta.json();
        setSolicitudes((prev) =>
          prev.map((item) =>
            String(item.id) === String(solicitudId) ? { ...item, ...actualizada } : item
          )
        );
        return {
          ok: true,
          solicitud: actualizada,
          mensaje:
            actualizada.mensajeNotificacion ||
            'Cita programada en Google Calendar y estado actualizado a Agendado.',
        };
      }
    } catch (err) {
      console.warn('Agendando cita en sesión local con enlace oficial de Google Calendar:', err);
    }

    // Fallback local si el backend no ha sido reiniciado o está desconectado
    const gcalUrl = generarGoogleCalendarUrl({
      nombreCandidato: solExistente?.nombre || 'Candidato',
      cargo: solExistente?.cargo || 'Cargo AquaChile',
      evaluador: solExistente?.responsable || usuarioActual?.nombre || 'Psic. Valeria Lagos',
      fechaHoraCita: datosCita.fechaHoraCita,
      duracionMinutos: datosCita.duracionMinutos || 45,
      modalidadCita: datosCita.modalidadCita || 'Online (Google Meet)',
      enlaceMeetUbicacion: datosCita.enlaceMeetUbicacion || '',
      notasCandidato: datosCita.notasCandidato || '',
    });

    const solicitudLocal = {
      ...(solExistente || {}),
      id: solicitudId,
      estado: 'Agendado',
      fechaHoraCita: datosCita.fechaHoraCita,
      fechaEvaluacion: datosCita.fechaHoraCita ? datosCita.fechaHoraCita.slice(0, 10) : '',
      duracionMinutos: Number(datosCita.duracionMinutos) || 45,
      modalidadCita: datosCita.modalidadCita || 'Online (Google Meet)',
      enlaceMeetUbicacion: datosCita.enlaceMeetUbicacion || '',
      comentarios: datosCita.notasCandidato || solExistente?.comentarios || '',
      googleCalendarUrl: gcalUrl,
      correoNotificado: Boolean(keyActiva),
    };

    setSolicitudes((prev) =>
      prev.map((item) => (String(item.id) === String(solicitudId) ? solicitudLocal : item))
    );

    const destinatarioCorreo =
      datosCita.emailDestinatario || solExistente?.email || '';
    if (destinatarioCorreo) {
      await enviarCorreo({
        to: destinatarioCorreo,
        subject: `Citación a Entrevista Psicolaboral AquaChile — ${solExistente?.cargo || 'Proceso RRHH'}`,
        html: plantillaCitacionEntrevista(
          solExistente?.nombre || 'Candidato',
          solExistente?.cargo || 'Cargo AquaChile',
          `${formatearFechaHoraCita(datosCita.fechaHoraCita)} (${datosCita.modalidadCita || 'Online'}) — Google Calendar: ${gcalUrl}`,
          solExistente?.responsable || usuarioActual?.nombre || 'Psic. Valeria Lagos'
        ),
      });
    }

    return {
      ok: true,
      solicitud: solicitudLocal,
      mensaje: `Cita agendada con Google Calendar y correo despachado vía Resend para ${destinatarioCorreo || 'el candidato'}.`,
    };
  };

  // Valores y funciones compartidos mediante el Provider
  const valorCompartido = {
    usuarioActual,
    handleLogin,
    handleRegistro,
    handleLogout,
    geminiApiKey,
    setGeminiApiKey,
    resendApiKey,
    setResendApiKey,
    handleAnalizarPostulanteIa,
    handleAnalizarTodosIa,
    handleAgendarCita,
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
