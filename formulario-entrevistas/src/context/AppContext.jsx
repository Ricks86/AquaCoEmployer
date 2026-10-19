import React, { createContext, useContext, useState, useEffect } from 'react';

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

/**
 * Proveedor del Contexto: envuelve a los componentes hijos y les da acceso al estado.
 */
export const AppProvider = ({ children }) => {
  // --- ESTADOS GLOBALES ---
  const [postulantes, setPostulantes] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [selectedSolicitudId, setSelectedSolicitudId] = useState(null);
  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    checking: true,
    message: 'Conectando con Backend...',
  });

  /**
   * Carga los postulantes y solicitudes desde la base de datos de Oracle vía Spring Boot.
   */
  const fetchBackendData = async () => {
    setBackendStatus((prev) => ({ ...prev, checking: true, message: 'Conectando...' }));

    try {
      // Hacemos ambas peticiones en paralelo con Promise.all para mayor rapidez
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

  // Carga inicial al montar la aplicación (useEffect con array vacío [])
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
      // Agregamos la nueva solicitud al inicio del arreglo en el estado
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

      // Actualizamos el estado reemplazando el elemento con el ID modificado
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
    formData.append('email', datosCandidato.email);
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
        body: formData, // fetch infiere automáticamente multipart/form-data con boundary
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

  // Valores y funciones compartidos mediante el Provider
  const valorCompartido = {
    postulantes,
    solicitudes,
    selectedSolicitudId,
    setSelectedSolicitudId,
    backendStatus,
    fetchBackendData,
    handleDescargarCv,
    handleCreateSolicitud,
    handleSaveEvaluacion,
    handlePortalPostulacion,
  };

  return <AppContext.Provider value={valorCompartido}>{children}</AppContext.Provider>;
};

/**
 * Hook personalizado (Custom Hook) para consumir el contexto fácilmente.
 * Ejemplo de uso en cualquier componente:
 *   const { postulantes, handleCreateSolicitud } = useApp();
 */
export const useApp = () => {
  const contexto = useContext(AppContext);
  if (!contexto) {
    throw new Error('useApp debe ser utilizado dentro de un <AppProvider>');
  }
  return contexto;
};
