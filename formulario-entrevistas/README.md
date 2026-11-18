# 🛡️ AquaChile SAC — Frontend (React 19 + Vite)
### Sistema de Apoyo y Contratación • Módulo de Entrevistas y Selección de Personal

> Proyecto de Frontend desarrollado para la **Evaluación Parcial N° 2 (30%)** de la asignatura **DSY1104 de Duoc UC**, orientado al caso real de vinculación con el medio (**VcM**) con **AquaChile**.

---

## 📌 1. Problemática del Proyecto (Caso Real AquaChile)
AquaChile es el segundo productor mundial de salmón y opera faenas marinas y plantas de proceso a lo largo de más de 2.000 km de costa en zonas de aislamiento geográfico (Región de Los Lagos, Aysén y Magallanes). Los turnos operacionales (14x14) no pueden quedar descubiertos. Anteriormente, la selección dependía de planillas Excel desarticuladas y notas manuales tomadas durante videollamadas por Google Meet. Este frontend digitaliza y unifica todo el proceso mediante una consola ergonómica que asiste al psicólogo evaluador en tiempo real.

---

## 🏛️ 2. Arquitectura del Frontend
- **Single Page Application (SPA):** Navegación fluida y sin recargas de página mediante **React Router DOM v7**.
- **Jerarquía con Rutas Anidadas:** [`Layout.jsx`](src/layouts/Layout.jsx) provee el marco persistente ([`Header.jsx`](src/layouts/Header.jsx) y [`Sidebar.jsx`](src/layouts/Sidebar.jsx)), proyectando las vistas hijas en el componente `<Outlet />`.
- **Estado Global sin Prop Drilling:** [`AppContext.jsx`](src/context/AppContext.jsx) y el custom hook `useApp()` centralizan listas de postulantes, solicitudes y respuestas de entrevistas.
- **Componentes Controlados:** Todos los inputs, textareas y el slider clínico mantienen su valor enlazado al estado de React (`value={state}` + `onChange`), garantizando consistencia y validación en vivo.

---

## 📁 3. Guía de Carpetas (`src/`)

```
src/
├── assets/                       # Recursos estáticos e imágenes
├── components/                   # Componentes reutilizables
│   └── StatusBadge.jsx           # Badge de estados (Pendiente, En Proceso, etc.)
├── context/                      # Gestión de estado centralizado
│   └── AppContext.jsx            # Proveedor de estado global y hook useApp()
├── data/                         # Datos locales estáticos
│   └── bancoPreguntas.json       # Catálogo de 10 preguntas con respuesta esperada
├── layouts/                      # Componentes estructurales
│   ├── Header.jsx                # Cabecera con logo AquaChile y estado de conexión
│   ├── Layout.jsx                # Envoltorio maestro con <Outlet />
│   └── Sidebar.jsx               # Menú de 3 bloques con <NavLink> e isActive
├── views/                        # Vistas principales accesibles por URL
│   ├── DashboardView.jsx         # Métricas y bienvenida
│   ├── DetalleEntrevistaView.jsx # Auditoría pregunta a pregunta con audio CLOB
│   ├── DetalleEvaluacionView.jsx # Dictamen psicolaboral con 4 criterios
│   ├── GuiaEntrevistaView.jsx    # ⭐ Consola de entrevista en paralelo a Meet
│   ├── ListadoSolicitudesView.jsx# Catálogo de vacantes abiertas
│   ├── NuevaSolicitudView.jsx    # Formulario controlado de nueva solicitud
│   ├── PortalPostulacionView.jsx # Portal simulado de postulación
│   ├── PostulantesEntrevistadosView.jsx # Tabla de promedios clínicos
│   └── PostulantesView.jsx       # Recepción y gestión de candidatos
├── App.jsx                       # Rutas anidadas y envoltura de contexto
├── index.css                     # Configuración de Tailwind CSS v4
├── main.jsx                      # Entrada con createRoot sobre index.html
├── normalizarEmail.js            # Función pura de sanitización de correos
└── normalizarEmail.test.js       # Pruebas automatizadas con Vitest (Clase 9)
```

---

## 📦 4. Dependencias del Proyecto (`package.json`)

| Dependencia | Versión | Rol e Impacto en el Proyecto |
| :--- | :---: | :--- |
| **react** | `^19.2.8` | Motor reactivo, hooks (`useState`, `useContext`) y Virtual DOM. |
| **react-dom** | `^19.2.8` | Montaje de la aplicación en el DOM del navegador (`createRoot`). |
| **react-router-dom** | `^7.18.4` | Enrutamiento SPA con rutas anidadas (`<Outlet />`) y `<NavLink>`. |
| **lucide-react** | `^1.57.0` | Íconos SVG puros con soporte completo de Tree-Shaking. |
| **tailwindcss** | `^4.3.3` | Estilos utility-first y compilación Just-In-Time (JIT < 15 KB). |
| **@tailwindcss/vite** | `^4.3.3` | Plugin oficial de Vite para procesamiento ultraveloz de Tailwind v4. |
| **vite** | `^8.3.0` | Bundler y servidor de desarrollo basado en Native ES Modules. |
| **vitest** | `^5.0.5` | Framework de testing unitario para `npm test`. |
| **oxlint** | `^1.81.0` | Linter estático escrito en Rust de máxima velocidad. |

---

## 🧪 5. Testing Automatizado y Scripts

```bash
# Servidor de desarrollo (Vite)
npm run dev

# Ejecutar pruebas unitarias con Vitest (Clase 9)
npm test

# Linter estático ultrarrápido (Oxlint)
npm run lint

# Compilación para producción
npm run build
```

---

## 💡 6. Claves para la Evaluación Oral
- **Tailwind vs Bootstrap 5:** Tailwind genera un bundle mucho más ligero (<15 KB con JIT), permite la identidad de marca de AquaChile y no produce conflictos con el Virtual DOM de React.
- **Testing Unitario:** `normalizarEmail.test.js` valida 4 escenarios de sanitización de correos para evitar colisiones en la base de datos de candidatos.
- **Hot Module Replacement (HMR):** Cualquier modificación solicitada en vivo por el docente se refleja en pantalla en <50ms gracias a Vite y React Fast Refresh sin recargar el navegador.

---
*Para más detalles técnicos y la guía de estudio completa con simulador de preguntas de examen, consulta el [README principal](../README.md) y el portal local en `/estudio/index.html`.*
