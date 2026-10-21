# 📚 GUÍA DIDÁCTICA: REACT, REACT ROUTER Y FUNCIONES DEL PROYECTO
> **Destinada a estudiantes que están aprendiendo React**  
> *Proyecto: AquaChile - Sistema de Evaluación Psicolaboral (SAC)*

---

## 📑 ÍNDICE
1. [¿Cómo funciona React? (Conceptos Clave)](#1-cómo-funciona-react-conceptos-clave)
2. [Hooks Nativos de React Explicados](#2-hooks-nativos-de-react-explicados)
3. [React Router DOM: Navegación de una SPA](#3-react-router-dom-navegación-de-una-spa)
4. [Explicación de las Funciones del Proyecto](#4-explicación-de-las-funciones-del-proyecto)
5. [Métodos de JavaScript Más Usados en los Componentes](#5-métodos-de-javascript-más-usados-en-los-componentes)
6. [Flujo de Datos Completo (Oracle DB ↔ Spring Boot ↔ React)](#6-flujo-de-datos-completo)
7. [Archivos Movidos a la Carpeta `sobrante/`](#7-archivos-movidos-a-la-carpeta-sobrante)
8. [Estructura de Carpetas del Frontend (`src/`)](#8-estructura-de-carpetas-del-frontend-src)

---

## 1. ¿Cómo funciona React? (Conceptos Clave)

### ¿Qué es una Single Page Application (SPA)?
Tradicionalmente, en una web clásica, cada vez que hacías clic en un enlace (`<a href="/contacto.html">`), el navegador pedía un nuevo archivo HTML al servidor, la pantalla parpadeaba en blanco y se recargaba todo desde cero.

En **React**, existe **un único archivo HTML** (`index.html`) con un `<div id="root"></div>`. React se apodera de ese `<div>` y monta o desmonta componentes de JavaScript según lo que el usuario esté haciendo, **sin recargar jamás la página entera**. Esto produce una experiencia ultra rápida y fluida similar a una aplicación de escritorio o móvil.

### ¿Qué es JSX?
Es la sintaxis que parece HTML dentro de archivos `.jsx`. Por detrás, Vite y React transforman ese código en llamadas a funciones de JavaScript (`React.createElement`).  
*Regla de oro:* En JSX no usamos `class=""` sino `className=""` (porque `class` es una palabra reservada en JS) y cada etiqueta abierta debe cerrarse.

---

## 2. Hooks Nativos de React Explicados

Un **Hook** es una función especial provista por React (cuyo nombre siempre empieza con `use`) que le permite a un componente funcional conectarse con el motor interno de React.

### 1. `useState`
```javascript
const [nombre, setNombre] = useState('Camila');
```
* **¿Qué hace?**: Declara una variable de estado (`nombre`) y una función para modificarla (`setNombre`).
* **¿Por qué se usa?**: Si usas una variable normal de JS (`let nombre = 'Camila'`), cuando cambies su valor, la pantalla no se actualizará. Al usar `setNombre('Juan')`, **React se entera del cambio y re-renderiza automáticamente la interfaz visual**.

### 2. `useEffect`
```javascript
useEffect(() => {
  fetchBackendData();
}, []);
```
* **¿Qué hace?**: Ejecuta código secundario ("efectos") en momentos específicos del ciclo de vida del componente: al montarse en pantalla, al actualizarse o al desmontarse.
* **¿Por qué se usa?**: Para tareas que escapan al renderizado puro: llamadas a APIs (fetch), temporizadores o suscripción a eventos.
* **El arreglo de dependencias `[]`**:
  * `[]` (vacío): Se ejecuta **una sola vez**, justo cuando el componente aparece en la pantalla (equivalente a "al cargar la página").
  * `[id]`: Se ejecuta cada vez que el valor de la variable `id` cambie.

### 3. `createContext` y `useContext`
```javascript
// Creación:
const AppContext = createContext();

// Consumo:
const { postulantes } = useContext(AppContext);
```
* **¿Qué hace?**: Crea un canal de datos global accesible por cualquier componente hijo.
* **¿Por qué se usa?**: En React, normalmente la información viaja de padres a hijos mediante `props`. Si un bisnieto necesita datos del abuelo, tendrías que pasar la prop por todos los componentes intermedios (problema conocido como **Prop Drilling**). El Contexto actúa como una "radio emisora": el Provider emite y cualquier componente sintoniza con `useContext`.

### 4. `useRef`
```javascript
const fileInputRef = useRef(null);
// Uso: fileInputRef.current.click();
```
* **¿Qué hace?**: Guarda una referencia directa a un elemento real del DOM (como un input HTML) que persiste entre renders sin provocar re-renderizados al cambiar.
* **¿Por qué se usa en el proyecto?**: En `PortalPostulacionView.jsx`, el `<input type="file">` nativo del navegador es tosco y difícil de estilizar. Por eso lo ocultamos (`className="hidden"`) y creamos una caja bonita con Tailwind; cuando el usuario hace clic en la caja, llamamos a `fileInputRef.current.click()` para abrir la ventana de selección de archivos.

---

## 3. React Router DOM: Navegación de una SPA

Librería estándar de la industria para manejar rutas y URLs en React.

### 1. `<BrowserRouter>` (en `main.jsx`)
* Envuelve toda la aplicación. Escucha los cambios en la barra de direcciones del navegador utilizando la History API de HTML5 y le avisa a React Router qué componente debe mostrarse.

### 2. `<Routes>` y `<Route>` (en `App.jsx`)
* `<Routes>`: Evalúa la URL actual y busca cuál `<Route>` coincide con ella.
* `<Route path="postulantes" element={<PostulantesView />} />`: Si la URL es `/postulantes`, dibuja la vista `PostulantesView`.
* `<Route index element={<DashboardView />} />`: Es la ruta por defecto cuando estamos en la raíz (`/`).
* `<Route path="*" element={<Navigate to="/" replace />} />`: Ruta comodín. Si el usuario escribe una URL inexistente (ej. `/cualquier-cosa`), lo redirige al inicio evitando páginas en blanco.

### 3. `<Outlet />` (en `Layout.jsx`)
* Define el "espacio reservado" dentro de una plantilla compartida.
* Permite que el `Header` y el `Sidebar` se mantengan fijos en la pantalla, mientras que dentro del `<Outlet />` se intercambian dinámicamente las distintas vistas según la URL.

### 4. `<Link>` vs `<a href="...">`
* **NUNCA uses `<a href="...">` para rutas internas en React.** El enlace `<a>` provoca una recarga completa del navegador, destruyendo el estado de la aplicación.
* `<Link to="/solicitudes">` cambia la URL instantáneamente sin recargar la página.

### 5. `<NavLink>` (en `Sidebar.jsx`)
* Es idéntico a `<Link>`, pero con un superpoder: sabe si la ruta a la que apunta es la que está activa actualmente en el navegador.
* Proporciona la variable `{ isActive }` que usamos para pintar el botón en verde azulado (`bg-teal-50 text-teal-700`) cuando el usuario está en esa sección.

### 6. `useNavigate()`
```javascript
const navigate = useNavigate();
// Tras guardar los datos exitosamente:
navigate('/solicitudes');
```
* Permite cambiar de pantalla por código (navegación programática), por ejemplo tras enviar un formulario exitosamente.

### 7. `useParams()`
```javascript
const { id } = useParams(); // Lee el ':id' de la ruta '/solicitudes/:id'
```
* Extrae los parámetros dinámicos de la URL. Si la URL es `/solicitudes/SOL-4`, la variable `id` valdrá `"SOL-4"`.

### 8. `useSearchParams()`
```javascript
const [searchParams] = useSearchParams();
const id = searchParams.get('postulanteId'); // Lee '?postulanteId=2'
```
* Lee los parámetros de consulta (query strings) que van después del signo `?` en la URL.

---

## 4. Explicación de las Funciones del Proyecto

Todas las funciones clave que manejan datos están centralizadas en `src/context/AppContext.jsx`:

### 1. `fetchBackendData()`
* **Propósito**: Descargar desde Spring Boot los postulantes y las solicitudes guardadas en la base de datos de Oracle Cloud.
* **¿Por qué usa `Promise.all`?**: En lugar de esperar a que termine la petición de postulantes para luego empezar la de solicitudes, lanza ambas peticiones en paralelo (`Promise.all([fetch(...), fetch(...)])`), reduciendo el tiempo de carga a la mitad.
* **Resultado**: Llena los estados `postulantes` y `solicitudes` y actualiza la pastilla de estado del Header ("Backend Conectado (Oracle DB)").

### 2. `handleCreateSolicitud(datos)`
* **Propósito**: Enviar una petición `POST` en formato JSON a `/api/solicitudes` para registrar una nueva entrevista de evaluación psicológica.
* **¿Por qué usa `setSolicitudes((prev) => [nuevaSol, ...prev])`?**: Es una actualización inmutable. En lugar de hacer `push()` (lo cual mutaría el array y React no detectaría el cambio), crea un nuevo array con la nueva solicitud al inicio seguida de todas las anteriores (`...prev`).

### 3. `handleSaveEvaluacion(solicitudId, datosEvaluacion)`
* **Propósito**: Enviar una petición `PUT` a `/api/solicitudes/{id}` con el estado (Pendiente, En proceso, Finalizada), la fecha, las observaciones clínicas y los 4 checkboxes del checklist.
* **¿Por qué usa `.map()`?**: Recorre el arreglo de solicitudes en el estado y, cuando encuentra la que tiene el ID editado, la reemplaza con los nuevos datos (`{ ...item, ...solicitudActualizada }`), dejando las demás intactas.

### 4. `handlePortalPostulacion(datosCandidato)`
* **Propósito**: Enviar los datos del formulario público del candidato junto con su archivo de currículum en PDF/Word.
* **¿Por qué usa `FormData` en lugar de JSON?**: Los archivos binarios (como un PDF) no se pueden enviar fácilmente como JSON puro. `FormData` genera una petición multipart (`multipart/form-data`) que viaja al backend y permite a Spring Boot guardar el archivo en disco (`uploads/`) y los datos en Oracle DB.

### 5. `handleDescargarCv(postulanteId)`
* **Propósito**: Llama al endpoint `/api/postulantes/{id}/cv`.
* **¿Por qué usa `window.open(url, '_blank')`?**: Abre una nueva pestaña en el navegador con la URL del archivo, permitiendo al usuario visualizar el PDF en línea o descargarlo directamente.

### 6. `useApp()` (Custom Hook)
* **Propósito**: Simplificar el acceso al contexto.
* **¿Por qué se crea?**: Para que ningún componente tenga que escribir `import { useContext } from 'react'` y `import { AppContext } from '...'` en cada archivo. Basta con hacer:
  ```javascript
  const { solicitudes, handleCreateSolicitud } = useApp();
  ```
  Además, incluye una validación que lanza un error claro si olvidas envolver el componente con el `<AppProvider>`.

### 7. `handleSubmit(e)` y `e.preventDefault()` (en vistas de formulario)
* **Propósito**: Cuando un usuario presiona "Enviar" en un `<form>`, el comportamiento por defecto de los navegadores es enviar una petición HTTP clásica y recargar toda la página.
* `e.preventDefault()` cancela ese comportamiento nativo para que React tome el control, valide los campos y haga la llamada con `fetch()` de forma asíncrona.

---

## 5. Métodos de JavaScript Más Usados en los Componentes

React premia el uso de funciones de orden superior para manipular listas:

1. **`.map()`**: Transforma cada elemento de una lista en un elemento visual JSX.
   ```javascript
   {postulantes.map(p => <tr key={p.id}><td>{p.nombre}</td></tr>)}
   ```
   *Nota:* Siempre requiere la propiedad `key={...}` para que React identifique qué elementos cambiaron.
2. **`.filter()`**: Crea un nuevo arreglo solo con los elementos que cumplen una condición.
   * Usado en `PostulantesView` y `ListadoSolicitudesView` para búsquedas en tiempo real.
3. **`.find()`**: Devuelve el primer elemento que coincida con una condición (usado en `DetalleEvaluacionView` para buscar la solicitud cuyo `id` coincide con el de la URL).
4. **`.slice(0, 4)`**: Toma solo los primeros 4 elementos de una lista (usado en el Dashboard para mostrar únicamente las 4 solicitudes más recientes).

---

## 6. Flujo de Datos Completo

```
[ Navegador Web / React ]
       │
       │ 1. useApp() ejecuta fetch('http://localhost:8080/api/...')
       ▼
[ Servidor Java Spring Boot ]
       │
       │ 2. PostulanteController / SolicitudController
       │ 3. Repositorios JPA (Spring Data)
       ▼
[ Base de Datos Oracle Cloud ] (Autonomous Database vía Wallet)
       │
       │ 4. Retorna filas SQL mapeadas a Entidades Java
       ▼
[ Spring Boot Controller ]
       │
       │ 5. Convierte Entidades a DTOs JSON
       ▼
[ React AppContext (useState) ]
       │
       │ 6. Actualiza estado -> React re-renderiza componentes automáticamente
       ▼
[ Componentes Visuales (Dashboard, Tablas, Formularios) ]
```

---

## 7. Archivos Movidos a la Carpeta `sobrante/`

Para mantener el proyecto limpio, ordenado y centrado en el aprendizaje, se creó la carpeta `/sobrante/` en la raíz del proyecto y se trasladaron allí los siguientes elementos redundantes:

| Archivo / Carpeta en `sobrante/` | Razón de por qué no se usa |
| :--- | :--- |
| **`FormularioPostulacion.jsx`** | Componente monolítico de prueba del Sprint 2. Fue reemplazado por la arquitectura moderna de vistas (`PortalPostulacionView.jsx`, `DetalleEvaluacionView.jsx`, etc.). |
| **`App.css`** | Archivo CSS vacío con solo 2 líneas de comentarios. Todos los estilos del proyecto están gobernados limpiamente por Tailwind CSS en `index.css`. |
| **`hero.png`** y **`react.svg`** | Imágenes de ejemplo predeterminadas que generó la plantilla de Vite pero que no formaban parte del diseño de AquaChile. |
| **`root-package.json`**, **`root-package-lock.json`** y **`root-node_modules`** | Archivos generados por accidente si se ejecutaba `npm install` en la raíz general en lugar de dentro de la carpeta `formulario-entrevistas/`. |

---

## 8. Estructura de Carpetas del Frontend (`src/`)

Para mantener un proyecto profesional, limpio y escalable, los archivos del frontend se dividen según su responsabilidad arquitectónica:

```text
src/
├── assets/                  # Recursos estáticos (imágenes corporativas, logos)
├── components/              # Componentes de interfaz reutilizables y atómicos
│   └── StatusBadge.jsx      # Pastilla visual de estado (Pendiente, En proceso, Finalizada)
├── context/                 # Estado global y comunicación HTTP con el backend
│   └── AppContext.jsx       # Context API y Custom Hook useApp()
├── layouts/                 # Componentes de estructura y plantilla envolvente
│   ├── Layout.jsx           # Contenedor base con Header, Sidebar y <Outlet />
│   ├── Header.jsx           # Barra superior corporativa y estado de conexión
│   └── Sidebar.jsx          # Barra lateral con navegación activa (<NavLink>)
├── views/                   # Pantallas completas vinculadas a cada ruta (páginas)
│   ├── DashboardView.jsx        # Pantalla principal con estadísticas y métricas
│   ├── PostulantesView.jsx      # Bandeja de postulantes y filtros de búsqueda
│   ├── ListadoSolicitudesView.jsx # Listado general de procesos de evaluación
│   ├── NuevaSolicitudView.jsx   # Formulario de alta de solicitud
│   ├── DetalleEvaluacionView.jsx # Ficha técnica y registro de notas/dictamen
│   └── PortalPostulacionView.jsx # Portal público externo para candidatos
├── App.jsx                  # Declaración de rutas y jerarquía con React Router
├── index.css                # Estilos globales y utilidades de Tailwind CSS v4
└── main.jsx                 # Punto de entrada de React con <BrowserRouter>
```

### ¿Por qué se separan así?
1. **`layouts/` vs `views/`**: El layout se mantiene visible y fijo en la pantalla, mientras que las *views* son las que se intercambian dentro del `<Outlet />` según la URL que visite el usuario.
2. **`components/`**: Aloja componentes pequeños, puros y reutilizables en múltiples pantallas (como botones, insignias de estado, modales).
3. **`context/`**: Desacopla la lógica de datos y llamadas de red de los componentes puramente visuales.

---
*Documento generado con fines educativos para el dominio de React 19, React Router 7, Tailwind CSS y Spring Boot.*

