# 🛡️ AquaCoEmployer - AquaChile
### Plataforma Web Full-Stack de Selección, Agendamiento y Asistencia en Entrevistas Psicolaborales con IA

## 📌 1. Problemática del Proyecto 

### El Contexto Industrial
**AquaChile** es el segundo mayor productor mundial de salmón y el principal empleador de la industria acuícola en el sur de Chile. Sus operaciones productivas (centros de cultivo en mar, pisciculturas en tierra y plantas de proceso primario y secundario) se extienden a lo largo de más de 2.000 kilómetros de costa en zonas de aislamiento geográfico crítico:
- **Región de Los Lagos:** Puerto Montt, Calbuco, Quellón, Castro y archipiélago de Chiloé.
- **Región de Aysén:** Puerto Aysén, Puerto Cisnes y canales australes remotos.
- **Región de Magallanes:** Puerto Natales y Punta Arenas.

### La Dificultad Operativa
**Procesos Manuales y Fragmentados:** El área de Gestión de Personas históricamente dependía de planillas de cálculo Excel dispersas entre distintas faenas, intercambio de currículums por correo y entrevistas psicolaborales realizadas por Google Meet sin una pauta clínica unificada.

### La Solución 
El **Sistema SAC** digitaliza y centraliza integralmente el ciclo de atracción y evaluación de talento:
- **Portal de Postulación (`/postular`):** Recepción pública de candidatos con carga de CV en PDF y confirmación automática por correo.
- **Evaluación y Ranking de CVs con Gemini IA:** Lectura automática del documento CV con puntaje `1–100` y resumen técnico-clínico.
- **Agenda de Citas + Google Calendar + Resend (`/agenda`):** Programación de entrevistas con generación de evento en Google Calendar y envío de citación HTML corporativa.
- **Módulo de Guía de Entrevista en Vivo (`/guia-entrevista`):** Consola ergonómica de pantalla dividida para trabajar en paralelo a Google Meet, con pauta por cargo, transcripción asistida por Gemini IA, calificación por pregunta y cálculo automático de promedio.
- **Dictamen Final y Notificación (`/solicitudes/:id`):** Checklist de 4 criterios psicolaborales y cierre del proceso (`Aprobado` / `Rechazado`) con notificación automática al candidato.

---

## 🚀 2. Detalles Generales del Proyecto

- **Nombre del Sistema:** AquaCoEmployer
- **Arquitectura:** Aplicación **Full-Stack** con Frontend SPA en **React 19 + Vite** y Backend REST en **Spring Boot 3.3.4 (Java 21)** conectado a **Oracle Cloud Autonomous Database**.
- **Modo de Respaldo Offline:** El frontend conserva datos semilla en [`seedFallback.js`](./formulario-entrevistas/src/data/seedFallback.js) y persistencia en `localStorage` para operar y demostrar flujos en caso de que el backend no esté levantado.
- **Integraciones Externas:**
  - **Google Gemini AI (`gemini-2.5-flash`):** Ranking de CVs y transcripción/análisis de audio de entrevistas.
  - **Resend API:** Envío transaccional de correos corporativos centralizado en [`ResendEmailService.java`](./backend/src/main/java/com/example/demo/service/ResendEmailService.java).
  - **Google Calendar:** Generación de enlaces `TEMPLATE` listos para agendar con 1 clic.
- **Marco Ético y Legal:** Conforme a las directrices de Duoc UC y la **Ley N° 19.628 sobre Protección de la Vida Privada** en Chile, los datos utilizados en pruebas académicas corresponden a registros ficticios y anonimizados.

---

## 🏛️ 3. Arquitectura del Sistema

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Navegador Web (React 19)                        │
│                                                                        │
│   App.jsx (BrowserRouter + RutaProtegidaRRHH + AppProvider)            │
│   ├── /postular              (PortalPostulacionView - Público)         │
│   ├── /login, /registro      (Autenticación RRHH)                      │
│   ├── /                      (DashboardView)                           │
│   ├── /postulantes           (PostulantesView + Ranking IA)            │
│   ├── /solicitudes           (ListadoSolicitudesView)                  │
│   ├── /solicitudes/nueva     (NuevaSolicitudView)                      │
│   ├── /agenda                (AgendaCitasView + Google Calendar)       │
│   ├── /solicitudes/:id       (DetalleEvaluacionView + Dictamen)        │
│   ├── /guia-entrevista       (GuiaEntrevistaView + Transcripción IA)   │
│   ├── /entrevistados         (PostulantesEntrevistadosView)            │
│   └── /detalle-entrevista/:id(DetalleEntrevistaView)                   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST JSON + Multipart
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    Backend Spring Boot 3.3.4 (Java 21)                 │
│                                                                        │
│   Controllers: Auth, Postulante, Solicitud, Entrevista, PreguntaBanco  │
│   Services:    GeminiCvService, GeminiEntrevistaService,               │
│                ResendEmailService                                      │
│   Persistence: Spring Data JPA / Hibernate ──► Oracle Cloud Wallet     │
└────────────────────────────────────────────────────────────────────────┘
```

### Flujo de Correos Automáticos (Resend)
1. **Inscripción (`POST /api/postulantes`):** Envía confirmación de recepción de postulación y CV al candidato.
2. **Agendamiento (`POST /api/solicitudes/{id}/agendar`):** Cambia el estado a `Agendado`, genera la URL de Google Calendar y envía la citación formal con fecha, hora, modalidad y enlace de videollamada/sala.
3. **Dictamen Final (`PUT /api/solicitudes/{id}`):** Cuando el evaluador selecciona **`Aprobado`** o **`Rechazado`** (con el checkbox de notificación activo), despacha el correo de bienvenida/próximos pasos o de cierre cordial.

---

## 📁 4. Guía de Carpetas

### Frontend (`formulario-entrevistas/src/`)
```
formulario-entrevistas/src/
├── assets/                       # Logotipos corporativos y recursos estáticos
├── components/
│   └── StatusBadge.jsx           # Badge de estado (Por agendar, Agendado, En evaluación, Finalizado, Aprobado, Rechazado)
├── context/
│   └── AppContext.jsx            # Estado global, conexión API REST y respaldo offline
├── data/
│   ├── bancoPreguntas.json       # Catálogo local de preguntas por cargo y competencias
│   └── seedFallback.js           # Datos semilla para operación offline
├── layouts/
│   ├── Header.jsx                # Barra superior con estado de conexión a Oracle DB y sesión
│   ├── Layout.jsx                # Marco maestro con Header, Sidebar y <Outlet />
│   └── Sidebar.jsx               # Menú de navegación lateral por módulos
├── services/
│   ├── audioMixerService.js      # Captura/mezcla de audio para transcripción de entrevistas
│   ├── entrevistaService.js      # Cliente HTTP para respuestas, audio y cierre de entrevistas
│   ├── resendService.js          # Cliente Resend para modo offline
│   └── resendService.test.js     # Tests unitarios del servicio Resend (Vitest)
├── templates/
│   ├── emailTemplates.js         # Plantillas HTML de respaldo offline
│   └── emailTemplates.test.js    # Tests unitarios de plantillas HTML (Vitest)
├── views/
│   ├── AgendaCitasView.jsx       # Programación de entrevistas con Google Calendar + Resend
│   ├── DashboardView.jsx         # Panel de métricas y últimas solicitudes
│   ├── DetalleEntrevistaView.jsx # Informe clínico con desglose por pregunta y transcripción
│   ├── DetalleEvaluacionView.jsx # Checklist de 4 criterios y dictamen final (Aprobado/Rechazado)
│   ├── GuiaEntrevistaView.jsx    # Consola de entrevista en vivo con asistencia IA
│   ├── ListadoSolicitudesView.jsx# Listado y filtros de solicitudes por estado y familia
│   ├── LoginView.jsx             # Inicio de sesión de personal RRHH
│   ├── NuevaSolicitudView.jsx    # Creación de solicitudes de evaluación
│   ├── PortalPostulacionView.jsx # Portal público de postulación y subida de CV
│   ├── PostulantesEntrevistadosView.jsx # Resumen de candidatos entrevistados y promedios
│   ├── PostulantesView.jsx       # Bandeja de postulantes con descarga de CV y Ranking IA
│   └── RegistroView.jsx          # Registro de nuevos evaluadores RRHH
├── agendaCitas.js                # Utilidades puras de formato horario y URL de Google Calendar
├── agendaCitas.test.js           # Tests unitarios de agendaCitas (Vitest)
├── normalizarEmail.js            # Sanitización de correos electrónicos
├── normalizarEmail.test.js       # Tests unitarios de normalizarEmail (Vitest)
├── rankingIa.js                  # Evaluación de CVs con Gemini desde cliente
├── rankingIa.test.js             # Tests unitarios de rankingIa (Vitest)
├── App.jsx                       # Enrutamiento y guardias de sesión
└── main.jsx                      # Punto de entrada React 19
```

### Backend (`backend/src/main/java/com/example/demo/`)
```
backend/src/main/java/com/example/demo/
├── config/                       # DataInitializer y WebConfig (CORS)
├── controller/                   # AuthController, PostulanteController, SolicitudController,
│                                 # EntrevistaController, PreguntaBancoController, SpaController
├── dto/                          # DTOs de entrada/salida (SolicitudDTO, PostulanteDTO, AgendarCitaRequest, etc.)
├── Model/                        # Entidades JPA (Postulante, Entrevista, Evaluador, Cargo, Familia, RespuestaEntrevista, PreguntaBanco)
├── repositories/                 # Repositorios Spring Data JPA
└── service/                      # GeminiCvService, GeminiEntrevistaService, ResendEmailService
```

---

## 📦 5. Dependencias Principales del Frontend (`package.json`)

| Paquete | Versión | Tipo | Rol en el Proyecto |
| :--- | :---: | :---: | :--- |
| **react** / **react-dom** | `^19.2.8` | Producción | Motor de componentes, hooks y renderizado SPA. |
| **react-router-dom** | `^7.18.4` | Producción | Enrutamiento declarativo y guardias de sesión RRHH. |
| **lucide-react** | `^1.57.0` | Producción | Iconografía SVG declarativa. |
| **tailwindcss** / **@tailwindcss/vite** | `^4.3.3` | Desarrollo | Estilos utility-first JIT con paleta corporativa AquaChile. |
| **vite** | `^8.3.0` | Desarrollo | Servidor de desarrollo ESM y empaquetador de producción. |
| **vitest** | `^5.0.5` | Desarrollo | Framework de testing unitario rápido compatible con Vite. |
| **oxlint** | `^1.81.0` | Desarrollo | Análisis estático de código y detección de imports/variables huérfanas. |

---

## 💡 6. Aspectos Técnicos y Pruebas Automatizadas

### A. Justificación Técnica: Tailwind CSS vs Bootstrap 5
Se adoptó **Tailwind CSS v4** por sobre Bootstrap 5 debido a:
- **Optimización JIT:** Compila únicamente las utilidades utilizadas en JSX, evitando CSS muerto.
- **Identidad Corporativa AquaChile:** Implementación directa de la paleta *Teal*, *Emerald* y *Slate* sin sobrescribir reglas con `!important`.
- **Integración limpia con React:** Sin manipulación imperativa del DOM ni dependencias de jQuery/Bootstrap JS.

### B. Cobertura de Pruebas Unitarias
- **Frontend (Vitest — 5 archivos, 19 tests):**
  - [`normalizarEmail.test.js`](./formulario-entrevistas/src/normalizarEmail.test.js): sanitización de correos (`trim`, minúsculas, valores nulos).
  - [`rankingIa.test.js`](./formulario-entrevistas/src/rankingIa.test.js): parseo y validación de puntajes IA.
  - [`agendaCitas.test.js`](./formulario-entrevistas/src/agendaCitas.test.js): formateo de fechas, cálculo de bloques horarios y URLs de Google Calendar.
  - [`emailTemplates.test.js`](./formulario-entrevistas/src/templates/emailTemplates.test.js) y [`resendService.test.js`](./formulario-entrevistas/src/services/resendService.test.js): plantillas HTML y envío/simulación en modo offline.
- **Backend (JUnit 5 + Mockito — 6 suites):**
  - `ResendEmailServiceTest`, `SolicitudControllerTest`, `EntrevistaControllerTest`, `EntrevistaDomainTest`, `PreguntaBancoControllerTest` y `PostulanteControllerTest`.

---

## 🛠️ 7. Instrucciones de Instalación y Ejecución

### Prerrequisitos
- **Node.js** 18+ y **npm**
- **Java JDK 21** (recomendado para ejecutar todas las suites de Mockito en backend; la compilación también es compatible con JDK 25) y **Maven** (`./mvnw`)
- **Oracle Cloud Wallet** (ubicado por defecto en `~/.oracle_wallet_sac` o indicado vía `TNS_ADMIN`)

### Variables de Entorno (Backend)
Antes de iniciar el servidor Spring Boot, configura las variables necesarias en tu terminal o archivo `.env`:

```bash
export ORACLE_DB_USERNAME=dev_Aqua
export ORACLE_DB_PASSWORD="tu_password_oracle"
export TNS_ADMIN="$HOME/.oracle_wallet_sac"

# Opcionales para habilitar IA, correos e integración con Microsoft Forms / Power Automate
export GEMINI_API_KEY="tu_gemini_api_key"
export RESEND_API_KEY="tu_resend_api_key"
export RESEND_FROM_EMAIL="AquaChile RRHH <onboarding@resend.dev>"
export POWER_AUTOMATE_TOKEN="tu_token_secreto_power_automate"
```

> **Modo túnel seguro (Power Automate):** Si expones el backend mediante ngrok o Cloudflare Tunnel para recibir `POST /api/postulantes/desde-forms`, arranca Spring Boot con `--spring.profiles.active=integration-tunnel` para bloquear el resto de endpoints con `404`.

### Arranque Rápido (Todo el Proyecto)
Puedes usar los scripts incluidos en la raíz:
- **Linux / macOS:** `./iniciar.sh`
- **Windows:** `iniciar_windows.bat`

### Ejecución Manual por Capas

```bash
# --- BACKEND (puerto 8080) ---
cd backend
./mvnw spring-boot:run
./mvnw test

# --- FRONTEND (puerto 5173) ---
cd formulario-entrevistas
npm install
npm run dev
npm test -- --run
npm run lint
npm run build
```
