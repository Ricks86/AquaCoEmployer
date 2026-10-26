# 🛡️ Sistema de Apoyo y Contratación (SAC) - AquaChile
### Plataforma Web de Selección y Asistencia en Entrevistas Psicolaborales en Tiempo Real

## 📌 1. Problemática del Proyecto 

### El Contexto Industrial
**AquaChile** es el segundo mayor productor mundial de salmón y el principal empleador de la industria acuícola en el sur de Chile. Sus operaciones productivas (centros de cultivo en mar, pisciculturas en tierra y plantas de proceso primario y secundario) se extienden a lo largo de más de 2.000 kilómetros de costa en zonas de aislamiento geográfico crítico:
- **Región de Los Lagos:** Puerto Montt, Calbuco, Quellón, Castro y archipiélago de Chiloé.
- **Región de Aysén:** Puerto Aysén, Puerto Cisnes y canales australes remotos.
- **Región de Magallanes:** Puerto Natales y Punta Arenas.

### La Dificultad Operativa
**Procesos Manuales y Fragmentados:** El área de Gestión de Personas históricamente dependía de planillas de cálculo Excel dispersas entre distintas faenas, intercambio de currículums por correo y entrevistas psicolaborales realizadas por Google Meet sin una pauta clínica unificada.

### La Solución 
El **Sistema Creado** digitaliza y centraliza integralmente el ciclo de atracción y evaluación de talento:
- Centraliza la recepción de postulantes y la apertura de solicitudes por familias de cargo.
- Incorpora el **Módulo de Guía de Entrevista en Vivo**: una consola ergonómica diseñada para trabajar en pantalla dividida en paralelo a Google Meet o en persona, permitiendo al evaluador consultar preguntas por cargo con su respectivo criterio clínico esperado, registrar la transcripción continua del diálogo, calificar cada respuesta mediante controles deslizantes de precisión y calcular de forma instantánea el promedio de ajuste al perfil.

---

## 🚀 2. Detalles Generales del Proyecto

- **Nombre del Sistema:** SAC — Sistema de Apoyo y Contratación AquaChile.
- **Alcance Actual:** Avance funcional del **Frontend en React**, que implementa la navegación completa de la aplicación, el catálogo de solicitudes, el flujo de postulación, la consola de entrevistas y la reportería clínica de candidatos evaluados.
- **Modo de Operación del MVP:** El frontend utiliza un **estado reactivo centralizado en memoria** respaldado por un catálogo estático (`bancoPreguntas.json`) y datos ficticios/anonimizados, permitiendo probar la totalidad de la experiencia de usuario (UX) y flujos operacionales sin requerir despliegues de infraestructura externa para esta entrega.
- **Marco Ético y Legal:** Conforme a las directrices de Duoc UC y la **Ley N° 19.628 sobre Protección de la Vida Privada** en Chile, todos los datos personales utilizados en esta etapa académica corresponden a registros ficticios y anonimizados.

---

## 🏛️ 3. Arquitectura del Frontend

El frontend está desarrollado bajo el estándar de **Single Page Application (SPA)** utilizando **React 19** y empaquetado con **Vite**.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Navegador Web (Cliente)                         │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                         App.jsx                                │   │
│   │    • BrowserRouter & Routes (React Router DOM v7)              │   │
│   │    • AppProvider (Context API - Única Fuente de la Verdad)     │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │                                    │
│                   ┌───────────────┴───────────────┐                    │
│                   ▼                               ▼                    │
│   ┌───────────────────────────────┐   ┌────────────────────────────┐   │
│   │       src/layouts/Layout      │   │    Consumo con useApp()    │   │
│   │  ├── Header.jsx (Branding/DB) │   │  • postulantes             │   │
│   │  ├── Sidebar.jsx (3 Bloques)  │   │  • solicitudes             │   │
│   │  └── <Outlet /> (Vistas)      │   │  • respuestasPorEntrevista │   │
│   └───────────────┬───────────────┘   └────────────────────────────┘   │
│                   │                                                    │
│                   ├─► /                       (DashboardView.jsx)      │
│                   ├─► /postulantes            (PostulantesView.jsx)    │
│                   ├─► /solicitudes            (ListadoSolicitudesView) │
│                   ├─► /solicitudes/nueva      (NuevaSolicitudView.jsx) │
│                   ├─► /guia-entrevista        (GuiaEntrevistaView.jsx) │
│                   ├─► /entrevistados          (PostulantesEntrevistados)│
│                   └─► /detalle-entrevista/:id (DetalleEntrevistaView)  │
└────────────────────────────────────────────────────────────────────────┘
```

### Principios Arquitectónicos Aplicados:
1. **Flujo de Datos Unidireccional:** Los datos fluyen de padres a hijos a través de props inmutables, manteniendo la predictibilidad del renderizado.
2. **Eliminación del *Prop Drilling* con Context API:** Mediante `AppContext.jsx` y el hook personalizado `useApp()`, cualquier vista puede acceder o modificar el estado global (ej. guardar una nueva respuesta de entrevista o registrar un postulante) sin necesidad de pasar callbacks a través de componentes intermedios no relacionados.
3. **Enrutamiento Anidado con `<Outlet />`:** Se define una plantilla base (`Layout.jsx`) con cabecera y barra lateral fija; el contenido central se intercambia dinámicamente según la ruta activa mediante `<Outlet />`, evitando parpadeos de navegación y reutilizando el marco visual.
4. **Virtual DOM y Reconciliación Eficiente:** Cada lista dinámica renderizada mediante `.map()` cuenta con su respectiva prop `key` única y estable, permitiendo al motor de React aplicar parches mínimos en el DOM real.
5. **Componentes Controlados:** Todos los formularios e inputs (como el slider de puntaje, áreas de transcripción y campos de texto) mantienen su valor enlazado a variables de estado (`value={state}` + `onChange`), garantizando validación inmediata y consistencia de datos antes de cualquier despacho.

---

## 📁 4. Guía de Carpetas 

Todo el código fuente del cliente reside dentro de la carpeta `formulario-entrevistas/src/`:

```
formulario-entrevistas/src/
├── assets/                       # Logotipos corporativos y recursos estáticos
├── components/                   # Componentes atómicos reutilizables en múltiples vistas
│   └── StatusBadge.jsx           # Badge dinámico con colores según el estado (Pendiente, En Proceso, etc.)
├── context/                      # Gestión de estado global de la aplicación
│   └── AppContext.jsx            # AppProvider y hook useApp() que exponen candidatos, solicitudes y entrevistas
├── data/                         # Almacenamiento de datos estáticos locales
│   └── bancoPreguntas.json       # Catálogo de 10 preguntas (transversales y técnicas) con respuestas esperadas
├── layouts/                      # Componentes estructurales de diseño marco
│   ├── Header.jsx                # Barra superior con logo AquaChile, estado de conexión y datos de sesión
│   ├── Layout.jsx                # Envoltorio maestro que ensambla Header, Sidebar y el marcador <Outlet />
│   └── Sidebar.jsx               # Menú de navegación organizado en 3 bloques con <NavLink> e indicador activo
├── views/                        # Vistas de página completa asociadas a rutas de React Router
│   ├── DashboardView.jsx         # Panel de bienvenida, métricas rápidas y resumen operativo
│   ├── DetalleEntrevistaView.jsx # Informe clínico de auditoría con desglose pregunta a pregunta y audio CLOB
│   ├── DetalleEvaluacionView.jsx # Ficha de evaluación clásica con checklist de 4 criterios psicolaborales
│   ├── GuiaEntrevistaView.jsx    # Consola principal de entrevista en paralelo a Meet (4 paneles interactivos)
│   ├── ListadoSolicitudesView.jsx# Tabla y tarjetas con las convocatorias de personal abiertas
│   ├── NuevaSolicitudView.jsx    # Formulario controlado de apertura de vacantes con validaciones
│   ├── PortalPostulacionView.jsx # Simulación de portal externo donde el candidato envía su CV
│   ├── PostulantesEntrevistadosView.jsx # Tabla de seguimiento con promedio clínico y barra de progreso
│   └── PostulantesView.jsx       # Bandeja de entrada de candidatos recibidos con filtros de estado
├── App.jsx                       # Declaración de rutas de React Router DOM y envoltura de AppProvider
├── index.css                     # Importación de utilidades de Tailwind CSS v4
├── main.jsx                      # Punto de entrada de React 19 (createRoot sobre index.html)
├── normalizarEmail.js            # Función pura de dominio para sanitización de correos de postulantes
└── normalizarEmail.test.js       # Pruebas unitarias automatizadas implementadas con Vitest
```

### Detalle de las Vistas Clave:
- **`GuiaEntrevistaView.jsx`:** Layout corporativo de 4 cuadrantes diseñado para pantallas divididas:
  1. *Barra Superior:* Datos del postulante, botón para abrir/descargar CV y selector desplegable para alternar de candidato.
  2. *Transcripción en Vivo (Sup. Izq.):* Área editable de texto continuo con exportación instantánea a archivo `.txt` mediante API `Blob`.
  3. *Evaluación de Pregunta Activa (Inf. Izq.):* Enunciado en curso, control deslizante de nota (escala 0% a 100% mapeada a 0.0 - 1.0), caja de observaciones clínicas y botón *"Terminar y subir pregunta"*.
  4. *Banco de Preguntas & Criterio Clínico (Der.):* Filtros por cargo o transversales, botón *"Hacer pregunta"* (que inyecta marcas de tiempo y respuestas simuladas) y recuadro inferior con la *"Respuesta esperada"* clínica.
- **`PostulantesEntrevistadosView.jsx`:** Muestra la lista de postulantes que ya tienen preguntas calificadas, su promedio clínico global y un enlace directo a su expediente.
- **`DetalleEntrevistaView.jsx`:** Ficha de auditoría donde se inspecciona cada pregunta evaluada, el fragmento exacto de respuesta capturado, el puntaje otorgado y las notas del psicólogo evaluador.

---

## 📦 5. Dependencias Usadas (Análisis de `package.json`)

A continuación se detalla la justificación técnica de cada dependencia declarada en `package.json`:

| Paquete | Versión | Tipo | Justificación y Rol en el Proyecto | ¿Qué ocurre si se elimina? |
| :--- | :---: | :---: | :--- | :--- |
| **react** | `^19.2.8` | Producción | Núcleo de la biblioteca. Provee el motor de componentes, hooks (`useState`, `useContext`, `useMemo`) y el Virtual DOM. | El proyecto no puede compilar ni ejecutarse. |
| **react-dom** | `^19.2.8` | Producción | Adaptador que conecta el Virtual DOM de React con el árbol DOM real del navegador mediante `createRoot`. | La pantalla queda en blanco; no se puede montar la aplicación en `index.html`. |
| **react-router-dom** | `^7.18.4` | Producción | Sistema de enrutamiento declarativo del lado del cliente para SPAs. Permite navegar entre vistas sin recargar la página. | Se pierde la navegación por URLs; requeriría crear un sistema rudimentario con condicionales en un solo archivo. |
| **lucide-react** | `^1.57.0` | Producción | Librería de iconografía en SVG nativo como componentes React. Permite control total de colores y tamaños con clases CSS. | Fallan los íconos del menú, botones y estados; deberían reemplazarse por imágenes o caracteres planos. |
| **tailwindcss** | `^4.3.3` | Desarrollo | Framework CSS utility-first con motor de compilación Just-In-Time (JIT). Genera únicamente los estilos en uso. | Se pierde toda la diagramación visual, colores corporativos e interfaz responsive. |
| **@tailwindcss/vite** | `^4.3.3` | Desarrollo | Plugin oficial de integración directa entre Tailwind CSS v4 y el pipeline de compilación de Vite. | Vite no procesaría la directiva `@theme` ni las clases utilitarias de Tailwind en tiempo de desarrollo. |
| **vite** | `^8.3.0` | Desarrollo | Entorno de desarrollo ultrarrápido basado en Native ES Modules (ESM) y empaquetador para producción con Rollup. | No se pueden ejecutar los comandos `npm run dev` ni `npm run build`. |
| **vitest** | `^5.0.5` | Desarrollo | Framework de testing unitario nativo para Vite. Reutiliza la misma configuración y ejecuta pruebas en milisegundos. | No se pueden ejecutar las pruebas automatizadas de `npm test` exigidas en la rúbrica (Clase 9). |
| **oxlint** | `^1.81.0` | Desarrollo | Linter de código estático de última generación escrito en Rust. Analiza el código hasta 100 veces más rápido que ESLint. | No impide compilar, pero se pierde la detección instantánea de variables huérfanas y errores comunes de JSX en `npm run lint`. |

---

## 💡 6. Aspectos Relevantes para la Evaluación y Defensa

### A. Justificación Técnica: Tailwind CSS vs Bootstrap 5 
Aunque la rúbrica formativa menciona Bootstrap 5 como referencia pedagógica, en este proyecto se adoptó **Tailwind CSS v4**:
- **Optimización de Recursos (Tree-Shaking / JIT):** Bootstrap incluye cientos de kilobytes de componentes prefabricados que no se utilizan. Tailwind compila únicamente las utilidades presentes en el código JSX, generando una hoja de estilos final menor a 15 KB.
- **Identidad Corporativa AquaChile:** Permite implementar con exactitud la paleta cromática de la empresa (tonos *Teal*, *Emerald* y *Slate*) sin tener que sobrescribir clases pesadas de Bootstrap (`!important`).
- **Arquitectura React sin Conflictos de DOM:** Muchos plugins de Bootstrap requieren manipular el DOM mediante JavaScript imperativo externo (jQuery o Bootstrap JS), lo que genera colisiones con el Virtual DOM de React. Tailwind es 100% declarativo y se acopla de forma limpia al paradigma de componentes.

### B. Pruebas Unitarias Automatizadas con Vitest
En el archivo [`normalizarEmail.test.js`](file:///formulario-entrevistas/src/normalizarEmail.test.js) se validan 4 escenarios críticos de sanitización de datos:
1. Eliminación de espacios en blanco al inicio y final (`trim`).
2. Conversión forzada a minúsculas (`toLowerCase`) para evitar colisiones de cuentas de candidatos.
3. Tolerancia ante entradas inválidas (`null`, `undefined`, números) retornando cadena vacía sin romper la app.
4. Caso combinado de estrés.
> **Valor para el Negocio:** Si un postulante en faena ingresa su correo con un espacio o mayúsculas accidentales, la sanitización evita que se rechace la notificación de su entrevista o falle la consulta relacional en base de datos.


---

## 🛠️ 7. Instrucciones de Instalación y Ejecución

### Prerrequisitos
- **Node.js:** Versión 18.0 o superior instalada.
- **NPM:** Gestor de paquetes incluido con Node.

### Comandos de Ejecución
Desde la raíz del proyecto o dentro de `formulario-entrevistas/`:

```bash
# 1. Ingresar a la carpeta de la aplicación frontend
cd formulario-entrevistas

# 2. Instalar dependencias del proyecto
npm install

# 3. Iniciar el servidor de desarrollo en vivo (puerto 5173)
npm run dev

# 4. Ejecutar las pruebas unitarias automatizadas con Vitest
npm test

# 5. Ejecutar el análisis estático de código con Oxlint
npm run lint

# 6. Compilar el bundle optimizado para despliegue de producción
npm run build
```

---
