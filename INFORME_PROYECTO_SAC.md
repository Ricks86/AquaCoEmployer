# 🛡️ INFORME GENERAL DEL PROYECTO SAC • AQUACHILE
### Sistema de Atracción, Selección y Entrevistas Psicolaborales
**Documento Técnico, Mapeo Arquitectónico y Diagnóstico de Estado para Argon**  
*Fecha de actualización: 18 de Noviembre de 2026*

---

## 1. RESUMEN EJECUTIVO Y ESTADO ACTUAL DEL PROYECTO

El **Sistema de Apoyo y Contratación (SAC)** es una plataforma web desacoplada diseñada para digitalizar, estandarizar y acelerar el ciclo de atracción y evaluación psicolaboral de **AquaChile**.

En las últimas jornadas, el equipo de desarrollo consolidó importantes avances mediante la integración de 4 Pull Requests mayores en la rama `main`:

| Commit / PR | Módulo / Feature | Impacto Principal |
| :--- | :--- | :--- |
| **PR #10** | `feature/login-registro` | Autenticación para RRHH, registro y protección de rutas con guardianes. |
| **PR #11** | `feature/testing-jacoco` | Testing con JUnit 5 + Mockito y cobertura automatizada con JaCoCo en Maven. |
| **PR #12** | `feature/resend` | Envío de correos transaccionales con Resend, proxy en Vite y modo Sandbox. |
| **PR #13** | `feature/ranking-ia` | Ranking inteligente de CVs (1 al 100) con Gemini IA y validación binaria de PDFs. |

El proyecto se encuentra **100% operativo**, con todas las suites de pruebas automatizadas pasando tanto en Frontend (16 tests Vitest) como en Backend (14 tests JUnit 5 / JaCoCo), y conectado a la base de datos **Oracle Autonomous Database** en la nube.

---

## 2. ARQUITECTURA GENERAL DEL SISTEMA

El sistema opera bajo un patrón desacoplado en tres niveles enriquecido con servicios en la nube para inteligencia artificial y mensajería transaccional:

```mermaid
flowchart TD
    subgraph CLIENTE["1. Capa de Presentación (Frontend SPA)"]
        A["React 19.2 + Vite 8"]
        B["Tailwind CSS v4"]
        C["React Router DOM 7"]
        D["Context API (AppContext)"]
        E["Guardianes de Ruta (RutaProtegidaRRHH)"]
    end

    subgraph PROXIES["Proxies de Integración Vite"]
        P1["Proxy /api -> http://localhost:8080"]
        P2["Proxy /resend-proxy -> https://api.resend.com"]
    end

    subgraph SERVIDOR["2. Capa de Negocio (Backend REST)"]
        F["Spring Boot 3.3.4 (Java 21)"]
        G["Controladores REST (Auth, Solicitud, Postulante, Entrevista)"]
        H["Servicio GeminiCvService (Validación Binaria y LLM)"]
        I["Spring Data JPA + Hibernate 6"]
        J["HikariCP Connection Pool"]
    end

    subgraph SERVICIOS_EXTERNOS["Servicios en la Nube"]
        K["Google Gemini API (gemini-2.5-flash / fallback)"]
        L["Resend Mail Delivery (API REST)"]
        M["Oracle Cloud (ATP Database en sa-santiago-1)"]
    end

    A --> P1
    A --> P2
    P1 --> G
    P2 --> L
    G --> H
    H --> K
    G --> I
    I --> J
    J -- "mTLS (Puerto 1522 / Wallet)" --> M
```

---

## 3. MAPEO DETALLADO DE MÓDULOS FUNCIONALES

### Módulo 1: Autenticación y Control de Acceso RRHH
- **Vistas Frontend:** `LoginView.jsx`, `RegistroView.jsx`.
- **Controlador Backend:** `AuthController.java` (`/api/auth/login`, `/api/auth/registro`).
- **Seguridad en Frontend:** El componente guardián `RutaProtegidaRRHH` (`App.jsx`) intercepta cualquier intento de ingreso a rutas internas sin sesión activa y redirige a `/login`.
- **Persistencia de Sesión:** Estado reactivo en `AppContext` respaldado en `localStorage` (`sac_usuario_sesion`). El `Header.jsx` muestra dinámicamente el nombre, correo y rol del evaluador, junto a la opción de cerrar sesión.

### Módulo 2: Portal Público de Postulaciones
- **Ruta:** `/postular` (o `/portal`) en `PortalPostulacionView.jsx`.
- **Acceso:** Libre y público, fuera del guardián de autenticación.
- **Flujo:** El postulante ingresa nombre, email, teléfono, área (familia), cargo y adjunta su CV (PDF/Word).
- **Notificación:** Al guardarse la postulación, dispara asíncronamente `plantillaPostulacionRecibida` mediante Resend con confirmación visual en el correo del usuario.

### Módulo 3: Ranking y Filtrado Inteligente de CVs con Gemini IA
- **Archivos Clave:** `GeminiCvService.java`, `rankingIa.js` y `PostulantesView.jsx`.
- **Validación Binaria Estricta:** El servicio analiza las firmas mágicas binarias del archivo (`%PDF-`, `PK\x03\x04` en DOCX o `\xD0\xCF\x11\xE0` en DOC) y busca el marcador `%%EOF`. Si el documento está corrupto o vacío, asigna inmediatamente **puntaje 0** con mensaje de error específico.
- **Ponderación IA (1 a 100):** Si el CV es legítimo, se envía a Gemini (con fallback automático entre `gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-1.5-flash`, etc.) evaluando concordancia con el cargo.
- **Categorización Visual en la Tabla:**
  - **Ajuste Alto (80-100):** Verde esmeralda.
  - **Ajuste Medio (50-79):** Ámbar.
  - **Ajuste Bajo (1-49):** Rosa/Rojo.
  - **CV Inválido / No Evaluado (0):** Gris pizarra con modal explicativo.
- **Operaciones:** Análisis unitario (`POST /api/postulantes/{id}/analizar-ia`) y análisis masivo de toda la base (`POST /api/postulantes/analizar-todos`).

### Módulo 4: Solicitudes de Entrevista y Citaciones
- **Vistas:** `ListadoSolicitudesView.jsx`, `NuevaSolicitudView.jsx`.
- **Controlador:** `SolicitudController.java`.
- **Automatización:** Al seleccionar un postulante y agendar la fecha, el sistema genera la solicitud en Oracle y envía automáticamente por correo la citación formal con recomendaciones para la videollamada.

### Módulo 5: Guía Ergonómica de Entrevista en Vivo
- **Vista:** `GuiaEntrevistaView.jsx`.
- **Diseño de 4 Bloques:**
  1. *Ficha del candidato y selector de cargo activo.*
  2. *Banco de preguntas por competencias filtradas por cargo o transversales.*
  3. *Consola de transcripción continua en tiempo real.*
  4. *Evaluación cuantitativa:* Calificación pregunta por pregunta mediante slider (0.00 a 1.00) con persistencia en `respuestas_entrevista` y cálculo automático de promedio ponderado.

### Módulo 6: Dictamen Clínico y Resolución
- **Vista:** `DetalleEvaluacionView.jsx`.
- **Evaluación Multicriterio:** Checklist de 4 dimensiones (Competencias, Test Zulliger/Lüscher, Referencias Laborales, Fit Cultural AquaChile).
- **Notificación de Cierre:** Al dictaminar `Aprobado` o `Rechazado`, se despacha un correo personalizado al postulante con los pasos siguientes o la devolución formal.

---

## 4. MAPEO EXHAUSTIVO DE ENDPOINTS REST (BACKEND)

| Método | Endpoint | Parámetros / Body | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/registro` | `{ nombre, email, cargo, password }` | Da de alta a un psicólogo/evaluador RRHH. |
| `POST` | `/api/auth/login` | `{ email, password }` | Valida credenciales de acceso al SAC. |
| `GET` | `/api/postulantes` | Ninguno | Retorna lista ordenada descendente de candidatos. |
| `POST` | `/api/postulantes` | `FormData` (nombre, email, cargo, cv...) | Registra candidato y evalúa su CV con Gemini IA. |
| `GET` | `/api/postulantes/{id}/cv` | `id` (Long) | Descarga el archivo físico del CV en su formato original. |
| `POST` | `/api/postulantes/{id}/analizar-ia` | `id`, Header `X-Gemini-Api-Key` | Reevalúa el CV de un postulante específico con IA. |
| `POST` | `/api/postulantes/analizar-todos` | Header `X-Gemini-Api-Key` | Ejecuta reanálisis en lote para toda la tabla. |
| `GET` | `/api/solicitudes` | Ninguno | Retorna solicitudes con estado y promedios. |
| `POST` | `/api/solicitudes` | `{ postulanteId, fecha, responsable... }` | Crea solicitud y activa proceso de selección. |
| `GET` | `/api/solicitudes/{id}` | `id` (Long o string `SOL-X`) | Detalle de solicitud y criterios clínicos. |
| `PUT` | `/api/solicitudes/{id}` | `ActualizarEvaluacionRequest` | Actualiza estado, comentarios y checklist clínico. |
| `GET` | `/api/entrevistas/activa/postulante/{id}` | `postulanteId` | Obtiene o crea la entrevista activa del candidato. |
| `POST` | `/api/entrevistas/{id}/respuestas` | `CrearRespuestaRequest` | Registra calificación y recalcula promedio en Oracle. |
| `PUT` | `/api/entrevistas/{id}/transcripcion` | `{ transcripcionCompleta }` | Guarda texto consolidado de la sesión de Meet. |
| `GET` | `/api/banco-preguntas` | Ninguno | Retorna catálogo de preguntas para el evaluador. |
| `GET` | `/api/banco-preguntas/cargo/{cargoId}` | `cargoId` (Long) | Preguntas específicas del cargo + transversales. |

---

## 5. MAPEO DEL MODELO DE DATOS (ORACLE CLOUD DB)

```mermaid
erDiagram
    EVALUADOR ||--o{ SOLICITUD : "supervisa"
    FAMILIA ||--|{ CARGO : "agrupa"
    CARGO ||--o{ POSTULANTE : "postula a"
    CARGO ||--o{ PREGUNTA_BANCO : "especifica"
    POSTULANTE ||--|| SOLICITUD : "origina"
    SOLICITUD ||--|| ENTREVISTA : "contiene"
    ENTREVISTA ||--|{ RESPUESTA_ENTREVISTA : "califica"

    EVALUADOR {
        int id PK
        string nombre
        string email
        string cargo
        string password
    }

    POSTULANTE {
        int id PK
        string nombre
        string email
        string tel
        int cargo_id FK
        string estado
        string cv
        int puntaje_ia
        string resumen_ia
    }

    SOLICITUD {
        int id PK
        int postulante_id FK
        date fecha
        string responsable
        string estado
        float puntaje_promedio
        boolean criterio_competencias
        boolean criterio_zulliger
        boolean criterio_referencias
        boolean criterio_fit_cultural
    }

    ENTREVISTA {
        int id PK
        int solicitud_id FK
        float puntaje_total
        clob transcripcion
    }

    RESPUESTA_ENTREVISTA {
        string id PK
        int entrevista_id FK
        string texto_pregunta
        string fragmento
        float puntaje
        string observaciones
    }
```

> [!NOTE]
> **Compatibilidad de Wallet sin espacios:** Se resolvió el error de Oracle JDBC cuando la ruta local contiene espacios (`Proyecto SAC`). El iniciador `iniciar.sh` enlaza automáticamente `~/.oracle_wallet_sac` hacia `backend/wallet`, garantizando conexión instantánea a Oracle Cloud ATP.

---

## 6. MATRIZ DE TESTING Y CALIDAD DE CÓDIGO

| Entorno | Framework | Tests | Estado | Cobertura / Alcance |
| :--- | :--- | :---: | :---: | :--- |
| **Frontend** | Vitest 5.0.5 | **16** | ✅ 100% Pass | Normalización email, ranking IA, plantillas y servicio Resend. |
| **Backend** | JUnit 5 + Mockito + JaCoCo | **14** | ✅ 100% Pass | Dominio Entrevista, Solicitud, Postulante, Preguntas, Prefijos SOL. |

Para generar el reporte interactivo de cobertura:
```bash
cd backend
JAVA_HOME="/home/duckyrichii/.jdks/temurin-21.0.11" ./mvnw clean test
# Reporte generado en: backend/target/site/jacoco/index.html
```

---

## 7. PUNTOS CRÍTICOS Y MEJORAS PROPUESTAS PARA DISCUTIR CON ARGON

### 1. Seguridad de Credenciales (Urgencia Alta)
- **Situación:** En `AuthController.java` y `Evaluador.java`, las contraseñas se almacenan en texto plano en la base de datos y la sesión se gestiona con `localStorage`.
- **Propuesta para Argon:** Añadir `spring-boot-starter-security` con `BCryptPasswordEncoder` para encriptar los hashes de contraseña y emitir un token JWT básico o cookie HTTP-only.

### 2. Automatización del Ranking IA en el Portal de Postulación
- **Situación:** Actualmente el análisis de CV ocurre tras guardar o bajo demanda con el botón en la vista de postulantes.
- **Propuesta para Argon:** Que al subir el CV en `/postular`, el backend procese en background el PDF con Gemini para que cuando el evaluador abra `/postulantes`, el ranking y resumen ya estén calculados.

### 3. Estandarización de Enums y Estados
- **Situación:** En algunas vistas se utilizan strings `"Pendiente"`, `"En proceso"`, `"Aprobado"`, `"Rechazado"`, y en backend coexiste el enum `Estado` (`PENDIENTE`, `EN_EVALUACION`, `ENTREVISTADO`, `FINALIZADA`).
- **Propuesta para Argon:** Estandarizar un único contrato de estados en el DTO para evitar discrepancias de mayúsculas/minúsculas.

### 4. Modo Offline / Backup de Base de Datos
- **Situación:** Si la conexión a Oracle Cloud experimenta latencia o falta de internet, la app depende de memoria volátil.
- **Propuesta para Argon:** Habilitar un perfil Spring Boot con H2 local automático si la Wallet de Oracle no responde tras 5 segundos.

---

## 8. HOJA DE RUTA Y SIGUIENTES PASOS RECOMENDADOS

```mermaid
flowchart LR
    P1["Paso 1: Blindaje de Seguridad\n(BCrypt + Spring Security)"]
    P2["Paso 2: IA en Segundo Plano\n(Ranking inmediato en /postular)"]
    P3["Paso 3: Dashboard de Métricas\n(Gráficos distribución IA)"]
    P4["Paso 4: Empaquetado Final\n(Script de defensa + Docker/JAR)"]

    P1 --> P2 --> P3 --> P4
```

1. **Paso 1 (Inmediato):** Blindar la autenticación de RRHH con encriptación BCrypt antes de la entrega final.
2. **Paso 2:** Vincular el resultado del análisis IA de Gemini directamente a la ficha del candidato en `NuevaSolicitudView` para que el reclutador vea el puntaje sugerido antes de crear la cita.
3. **Paso 3:** Enriquecer el `DashboardView` con un gráfico que muestre la distribución de los postulantes por rango de compatibilidad IA (Ajuste Alto, Medio, Bajo).
4. **Paso 4:** Ensayo general de la defensa del proyecto utilizando la guía de estudio preparada en la carpeta `estudio/`.
