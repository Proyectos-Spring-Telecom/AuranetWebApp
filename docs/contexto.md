# AuraNet — Contexto del proyecto (frontend Angular)

Documento de referencia del estado **real** del código del frontend AuraNet (16 de diciembre de 2026, rama `main`, commit `cc658bd`). Describe qué es el sistema, cómo está construido, y el detalle de vistas, formularios, grids, botones, tabs, desplegables, modales, colores, estilos, animaciones, gráficas, mapas, layouts, validaciones, métodos, roles, permisos, servicios y APIs.

Las normas para implementar (qué se debe y qué no se debe hacer) están en **`docs/contrato.md`**. La explicación sencilla de cómo funciona cada módulo, paso a paso, y el registro de cambios están en **`docs/como-funciona.md`**.

---

## Índice

1. Qué es AuraNet
2. Stack y configuración
3. Estructura de carpetas
4. Arranque, routing y menú
5. Autenticación y sesión
6. Layout (topbar, sidebar, footer, tema)
7. Sistema visual (paleta, tipografías, componentes CSS globales, SweetAlert, tooltips, hojas adicionales)
8. Animaciones
9. Patrones transversales (grid, estatus, formularios, uploader S3, montos, fechas)
10. Roles y permisos
11. Módulos de negocio (detalle por módulo)
12. Gráficas
13. Mapas
14. Servicios `shared/services` (en uso y legado)
15. Páginas demo de la plantilla Minible
16. Hallazgos y deuda técnica observada

---

## 1. Qué es AuraNet

**AuraNet** ("Sistema de Gestión Auranet") es un sistema de gestión operativa para **casinos / salas de juego**.

Dominio:

- **Clientes** (operadores/cadenas) y su estructura física: **salas → zonas → máquinas / cajas**, con editor visual del plano de la sala.
- **Afiliados** (jugadores) y **monederos** electrónicos (saldo efectivo/promocional/puntos, RFID).
- Operación de efectivo: **bóveda (tesorería)** del día, **turnos de caja (POS)**, carga/descarga de monederos, traspasos y ajustes.
- **Ledger / transacciones**, **promociones** (rollover, vigencias), **tablero de KPIs**, **monitoreo** de salas en mapa.
- Administración: **módulos, permisos, roles, usuarios, clientes, bitácora**.

El frontend parte de la plantilla **Minible** (Themesbrand) y conserva sus demos. Existen restos de un proyecto anterior de transporte (**Transmovi**: vehículos, rutas, pasajeros, etc.) en servicios, enum de permisos y URLs de imágenes.

---

## 2. Stack y configuración

### 2.1 Dependencias clave (`package.json`, nombre `minible` v3.1.0)

| Área | Tecnología |
|---|---|
| Framework | Angular 17 (`@angular/*` ^17.0.6), TypeScript 5.2.2, RxJS 7.8, zone.js 0.14 |
| UI base | Bootstrap 5.3.2, `@ng-bootstrap/ng-bootstrap` 16, SCSS Minible |
| Grids / selects / fechas / charts de negocio | DevExtreme 24.1.6 + `devextreme-angular` |
| Feedback | SweetAlert2 11 |
| Formularios | Reactive Forms + Forms |
| i18n | `@ngx-translate/core` 15 con `StaticTranslateLoader` (español en el bundle) |
| QR | `qrcode` 1.5.4 (segundo factor) |
| Permisos (librería) | `ngx-permissions` 19 (registrado, sin carga real) |
| Mapas | Google Maps JS nativo (script en `index.html`), `@angular/google-maps` y Leaflet (`@asymmetrik/ngx-leaflet`) solo en demos |
| Charts demo | ApexCharts, Chart.js/ng2-charts, ECharts, Chartist (solo `/charts/*`) |
| Otros (demos/puntuales) | Firebase, CKEditor 5, FullCalendar, ngx-mask, ng-select, flatpickr, dropzone, owl-carousel, masonry, lightbox, ui-switch, simplebar, metismenujs |

Scripts: `start` = `ng serve --ssl`; `postinstall` = `node ./add-devextreme-license.js`. `src/main.ts` aplica `config({ licenseKey })` desde `./devextreme-license`.

### 2.2 `angular.json` (proyecto `minible-ng`)

- Builder `@angular-devkit/build-angular:browser`, salida `dist/minible-ng`.
- **Estilos (en orden):** `dx.common.css`, **`dx.fluent.saas.dark.compact.css`**, chartist, owl carousel (x2), ui-switch, lightbox, leaflet, `src/styles.scss`, `src/assets/scss/bootstrap.scss`, `src/assets/scss/app.scss`, `src/assets/scss/icons.scss`.
- `styles.scss` importa al final `styles-inputs-v2`, `styles-boveda` y `styles-sin-negrita`.
- Sin scripts globales.
- Configuración por defecto: desarrollo (`defaultConfiguration: ""`). Producción reemplaza `environment.ts` por `environment.prod.ts`, activa optimización y hashing.
- **Budgets:** initial 6 MB aviso / 7 MB error; `anyComponentStyle` 85 KB aviso / 90 KB error.
- `src/web.config`: reescritura a `index.html` y tipos MIME para publicar en IIS.

### 2.3 `src/index.html`

- `<title>AuraNet</title>`, `lang="en"`, favicon `assets/images/icono.png`.
- **Google Maps JS** ya no está aquí: `main.ts` agrega el script con `GOOGLE_MAPS_KEY` de `src/environments/.env` (§2.4).
- CDN: Material Icons, Font Awesome **4.3.0** y **4.7.0**, Unicons **3.0.1**.

### 2.4 Environments

| Archivo | `API_SECURITY` |
|---|---|
| `environment.ts` | `https://auran3t.mx/api` (comentado: `https://transmovi.mx/api`) |
| `environment.prod.ts` | `https://auran3t.mx/api` |

**Claves:** `src/environments/.env` (toda la carpeta `src/environments` está fuera de git y se entrega aparte; plantilla en `.env.example`) con `DEVEXTREME_LICENSE` y `GOOGLE_MAPS_KEY`. `generar-claves.js` crea `src/claves.ts` en `npm install`, `npm start` y `npm run build`.

### 2.5 `AppModule`

- `NgxPermissionsModule.forRoot()`, `BrowserAnimationsModule`, `HttpClientModule`, módulos DevExtreme, `TranslateModule.forRoot`, `LayoutsModule`, `NgbModule`, `AuthModule`. `schemas: [CUSTOM_ELEMENTS_SCHEMA]`.
- **Interceptores activos, en orden:** `InterceptService`, `SesionSalaInterceptor`, `IdempotencyInterceptor`, `ErrorInterceptor`, `TextosBovedaInterceptor` (detalle en §5.3). `JwtInterceptor` y `FakeBackendInterceptor` **no** están registrados.
- **Traducciones:** `StaticTranslateLoader` (`core/i18n`), español empaquetado en el bundle; ya no se pide `assets/i18n/es.json`.
- **Tooltips (`NgbTooltipConfig`):** `triggers = 'mouseenter:mouseleave'`, `container = undefined`, `placement = 'top'`, `tooltipClass = 'aura-tooltip'`, `openDelay/closeDelay = 0`, `animation = false`, `popperOptions → strategy: 'fixed'`.
- **Localización DevExtreme:** `locale('es')` más los mensajes de grupo. Las páginas definen sus textos (`mensajeAgrupar`, `infoText`).
- **`main.ts`:** aplica la licencia de DevExtreme y parcha `DxDateBox.writeValue` para convertir `''` en `null`.
- **`AppComponent`:** aloja el cargando global (`<app-cargando>`, controlado por `CargandoGlobal`) y la cortina de transición (750 ms) de las pantallas fuera del sistema.

---

## 3. Estructura de carpetas `src/app`

```
src/app/
├── account/            # AccountModule → auth: login, passwordreset, signup, verify, affiliation,
│                       # segundo-factor, cambiar-contrasena, auth-escena (fondo común)
├── core/               # guards, helpers (interceptores), i18n (traducciones empaquetadas),
│                       # services (auth, event, language, loader…), animaciones, haspermission.directive
├── entities/           # User, Credentials, ErrorMessage, Enums/permiso.enum
├── extrapages/         # plantilla: maintenance, comingsoon, 404, 500…
├── layouts/            # LayoutComponent, vertical, horizontal, topbar, sidebar (+menu.ts), rightsidebar, footer
├── pages/              # Módulos de negocio + demos Minible
└── shared/
    ├── services/       # HTTP de negocio + RolAcceso, AccionesSeguridad, PinSala, SegundoFactor… (+ legado transporte)
    ├── ui/             # Componentes y directivas reutilizables (§3.1)
    └── utils/          # Funciones comunes (§3.2)
```

Tema: `src/assets/scss/` (Minible) + `src/styles*.scss` (personalización AuraNet).

### 3.1 `shared/ui`

| Pieza | Para qué |
|---|---|
| `app-cargando` | Cargando del sistema, por pantalla o global |
| `app-form-preview` | Vista previa antes de guardar (solo en los módulos de §9.3) |
| `app-stat-card` | Totales de la cabecera de los listados |
| `app-media-avatar` | Imagen o iniciales en grids y vistas previas |
| `documentos-celda` | Documentos del cliente con visor |
| `qr-code` | QR del segundo factor |
| `app-pin-cajas` (standalone) | PIN de 4 a 6 dígitos en casillas, con ver/ocultar. Funciona como control de formulario |
| `input[appMonto]` (standalone) | Moneda o porcentaje mientras se escribe; el formulario recibe el número limpio |
| `app-page-title`, `app-loader` | Plantilla Minible |

### 3.2 `shared/utils`

| Archivo | Qué da |
|---|---|
| `api-error.ts` | `mensajeError(error, porDefecto)`, `codigoError` y códigos de la API (`MONEDERO_OTRA_SALA`, `MONEDERO_SIN_PIN`, `SEGUNDO_FACTOR_PENDIENTE`, `QR_VENCIDO`, `QR_USADO`, `QR_DISPOSITIVO_REVOCADO`) |
| `cargando-global.ts` | `CargandoGlobal.mostrar(texto)`, `terminar(1000)`, `alertaTrasCargando(opciones)` |
| `grid-admin.ts` | `VACIO` (`--`), `celdaVacia`, `aplicarFiltroLocal`, `LOOKUP_ESTATUS` |
| `formato-grid.ts` | `textoConUnidad`, `textoUnidadFija`, `textoMonedaMx`, `textoPorcentaje` |
| `ir-a-campo.ts` | Renglones `.sw-falta[data-campo]` de la alerta que llevan al campo |
| `validadores-monto.ts` | `dosDecimales` |
| `monto-input-formato.util.ts` | Formato de moneda para inputs sin `formControlName` |
| `contrasena-temporal.ts` | Contraseña temporal en memoria entre login y cambio |
| `descargar-codigos.ts` | Códigos de respaldo a `.txt` |
| `dx-date-box-input-attr.ts` | Atributos contra el autocompletado de Chrome |

---

## 4. Arranque, routing y menú

### 4.1 Rutas raíz (`app-routing.module.ts`)

| Path | Destino | Guard |
|---|---|---|
| `account` | lazy `AccountModule` | — |
| `login` | `LoginComponent` | `NoAuthGuard` |
| `''` | `LayoutComponent` + lazy `PagesModule` | `AuthGuard` |
| `pages` | lazy `ExtrapagesModule` | `AuthGuard` |

- `scrollPositionRestoration: 'top'`. `HashLocationStrategy` comentado.
- **No hay ruta comodín `**`** ni `redirectTo` para `''`.

### 4.2 Rutas de negocio (`pages/pages-routing.module.ts` + routing de cada módulo)

| Path | Componente | Notas |
|---|---|---|
| `/dashboard` | `DefaultComponent` | eager; también `/dashboards/default` |
| `/modulos` · `agregar-modulo` · `editar-modulo/:idModulo` | Lista / Agregar | |
| `/permisos` · `agregar-permiso` · `editar-permiso/:idPermiso` | Lista / Agregar | |
| `/roles` · `agregar-rol` · `editar-rol/:idRol` | Lista / Agregar | |
| `/usuarios` · `agregar-usuario` · `editar-usuario/:idUsuario` | Lista / Agregar | |
| `/bitacora` | `BitacoraComponent` | solo lista |
| `/clientes` · `agregar-cliente` · `editar-cliente/:idCliente` | Lista / Agregar | |
| `/salas` · `agregar-sala` · `editar-sala/:idSala` · `distribucion/:idSala` | Lista / Agregar / `DistribucionSalaComponent` | distribución con `data: { modoDistribucionSala: true }` |
| `/zonas` · `agregar-zona` · `editar-zona/:idZona` | Lista / Agregar | |
| `/maquinas` · `agregar-maquina` · `editar-maquina/:idMaquina` | Lista / Agregar | |
| `/cajas` · `agregar-caja` · `editar-caja/:idCaja` | Lista / Agregar | |
| `/afiliados` · `agregar-afiliado` · `editar-afiliado/:idAfiliado` | Lista / Agregar | |
| `/monederos` · `agregar-monedero` · `editar-monedero/:idMonedero` | Lista / Agregar | |
| `/tesoreria` · `abrir-boveda` · `agregar-tesoreria` · `editar-tesoreria/:idTesoreria` | Lista / AbrirBoveda / Agregar | las dos últimas sin botón que lleve a ellas |
| `/turnos` · `abrir-turno` | Lista / AbrirTurno | `abrir-turno` sin botón que lleve a ella |
| `/tablero-sala` | `OperacionSalaComponent` | |
| `/transacciones` | `ListaTransaccionesComponent` | |
| `/recarga` | `RecargaComponent` (POS) | |
| `/promociones` · `agregar-promocion` · `editar-promocion/:id` | Lista / Agregar | |
| `/monitoreo` | `MonitoreoComponent` | |
| `/cajero` | `CajeroComponent` | fuera del menú, datos de ejemplo |
| `/contacts/profile` · `/contacts/list` · `/contacts/grid` | Profile / demos | |

Ninguna ruta hija tiene guard propio: la única protección es `AuthGuard` (solo sesión).

### 4.3 Menú lateral (`layouts/sidebar/menu.ts`)

| Sección (`isTitle`) | Items (id · label · link) |
|---|---|
| 1001 Principal | 8 Tablero `/dashboard`; **27** Administración → 31 Módulos, 29 Permisos, 30 Roles, 3 Clientes, 32 Bitácora; 28 Usuarios `/usuarios` (ítem propio) |
| 1002 Organización | 2 Estructura → 5 Salas, 4 Zonas, 6 Máquinas, 37 Cajas, 40 Afiliados, 11 Monederos |
| 1003 Operación | 36 Bóveda `/tesoreria`; 38 Ap. Turnos `/turnos`; 59 Tablero de Sala `/tablero-sala`; 41 Transacciones; 57 POS `/recarga` |
| 1004 Gestión Comercial | 50 Promociones; **27** Monitoreo |
| 1005 Programas | 22 Lealtad `/lealtad` (**sin ruta**) |
| 1006 Cuenta | 10 Perfil `/contacts/profile` |

Comentados: Cajero (58), Indicadores (13–16), Tipo Estado, Efectivo, identificación/moneda (23–26), Finanzas (33–35). El id **27 está duplicado**. El menú **no se filtra** por permisos ni rol (§10).

---

## 5. Autenticación y sesión

### 5.1 `AuthenticationService` (`core/services/auth.service.ts`)

- `isAuthenticated()`: `sessionStorage.token` distinto de `null`, `'null'`, `'undefined'`, `''`.
- `setData(user)`: guarda `token`, `user` (respuesta completa del login) y `permissions`. `getUser()`, `getToken()`, `getPermissions()`, `cleanSession()`, `clearUserData()`, `failToken()`.
- `logout()`: `window.location.reload()` **antes** de limpiar `sessionStorage` y `localStorage`.
- Endpoints: `POST /login`, `POST /login/segundo-factor`, `POST /login/recuperar/confirmacion`, `PATCH /login/verify`, `GET|PUT /controlusuarios/{id}` (sin uso).

### 5.2 Entidad `User` (`entities/User.ts`)

`id, token, refreshToken?, nombre, apellidoPaterno?, apellidoMaterno?, nombreCompleto?, telefono, fechaCreacion, ultimoLogin, permisos[], email, idCliente?, imagenPerfil, user, rol, userName, fotoPerfil, logotipo, nombreCliente, apellidoPaternoCliente, apellidoMaternoCliente`.

`rol` es el id de rol (string/number) que usa `RolAccesoService`. `idSala` también se lee desde `user` en monederos.

### 5.3 Interceptores

| Interceptor | Qué hace |
|---|---|
| `InterceptService` (`account/auth/login/intercept.service.ts`) | Añade `Bearer <token>` salvo `SKIP_APP_AUTH` o `Authorization` ya puesto; `application/json` salvo `FormData` |
| `SesionSalaInterceptor` (`core/helpers`) | Roles 5 a 8: quita `idSala` e `idCliente` del cuerpo de POST, PATCH y PUT cuando son los mismos de la sesión |
| `IdempotencyInterceptor` | Encabezado `Idempotency-Key` en los POST de dinero (lista en `contrato.md` §10.4). Reutiliza la clave para la misma ruta y cuerpo hasta que termina bien o la API responde un 4xx distinto de 409 |
| `ErrorInterceptor` | 401 → cierra sesión y recarga (no en login, segundo factor ni ajuste de monedero). 403 `SEGUNDO_FACTOR_PENDIENTE` → `/account/segundo-factor`. Entrega siempre `ApiError { status, message, error, codigo, raw }`; textos propios para 404 sin mensaje y para falta de conexión |
| `TextosBovedaInterceptor` | Cambia "Tesorería" por "Bóveda" solo en los textos de la respuesta (`message`, `mensaje`, `error`, `descripcion`, `detail`) |

### 5.4 Guards

- `AuthGuard` (`core/guards/auth.guard.ts`): sin sesión → `/login` (sin `returnUrl`).
- `NoAuthGuard` (`core/guards/no-auth.guard.ts`): con sesión → `dashboard`.
- `account/auth/login/Guard/auth.guard.ts` (valida `route.data['permiso']` → `/unauthorized`): **no se usa**.

### 5.5 Pantallas de cuenta (`account/auth/*`)

Rutas: `/login` (raíz), `/account/login`, `reset-password`, `signup`, `verify`, `afiliacion`, `segundo-factor`, `cambiar-contrasena`.

**Login.** Pasos en pantalla: credenciales (`userName` email, `password`) y `mfa`.
- `POST /login` puede devolver `segundoFactor: 'requerido'` con `tokenDesafio` → paso `mfa`: app (6 dígitos) o respaldo (`XXXX-XXXX`) → `POST /login/segundo-factor { tokenDesafio, codigo }`.
- Código malo o `CODIGO_2FA_USADO`: se queda en el paso. Desafío vencido: regresa a credenciales.
- `finalizarLogin`: guarda la sesión; `debeCambiarPassword` → `/account/cambiar-contrasena`; `debeConfigurarSegundoFactor` → `/account/segundo-factor`; si no, "¡Apuesta Ganadora!" → `/dashboard`.
- El componente conserva los pasos `email` y `otp` (recuperación con código de 6 dígitos), pero **la plantilla no los muestra**; el enlace lleva a `reset-password`.

**Segundo factor.** Pasos escanear → respaldo, más estados activo y error. `GET /segundo-factor`, `POST /segundo-factor/alta|activar|codigos-respaldo|desactivar`.

**Cambiar contraseña.** Mayúscula, minúscula, número, símbolo y de 7 a 15 caracteres. `POST /login/cambiar/accesso { userName, password, passwordActual }`. Después sigue a segundo factor o dashboard.

**Recuperar** (`reset-password`): `POST /login/usuario/recuperar/acceso`; guarda `reset_token`. **Cambio con token** (`signup`): `reset_token` o `?token=`, `POST /login/cambiar/accesso` con ese Bearer.

**Afiliación** y **Verificación** (legado transporte): `POST /login/pasajero/registro` y `PATCH /login/verify`. El login ya no enlaza a afiliación.

### 5.6 Almacenamiento

- `sessionStorage`: `token`, `user`, `permissions`, `reset_token`, `verify_token`.
- Solo en memoria: contraseña temporal (`contrasena-temporal.ts`) y caché de "exige PIN" (`PinSalaService`).
- Cookie `lang` (LanguageService).

---

## 6. Layout

### 6.1 Estructura

- `LayoutComponent` → `<app-vertical>` (por defecto) o `<app-horizontal>`.
- Vertical: `#layout-wrapper` → `app-topbar`, `app-sidebar [isCondensed]`, `.main-content > .page-content > router-outlet`, `app-footer`; fuera, `app-rightsidebar`.
- Constantes (`layouts.model.ts`): `vertical`, modo `dark`, ancho `fluid`, posición `fixed`, topbar `dark`, sidebar `lg` y `dark`.
- `LayoutComponent` aplica atributos en `body`: `data-bs-theme`, `data-topbar`, `data-sidebar`, `data-layout-size`, `data-layout-scrollable`, `data-sidebar-size` (`lg` 250 px, `sm` 70 px solo iconos, `small` 160 px).
- `EventService` (Subject `{type,payload}`): eventos `changeLayout`, `changeMode`, `changeWidth`, `changePosition`, `changeTopbar`, `changeSidebarColor`, `changeSidebarSize`.
- Botón hamburguesa (`onToggleMobileMenu`): alterna `sidebar-enable`; ≥992 px alterna `lg`↔`sm`.

### 6.2 Topbar (`layouts/topbar`)

- `header#page-topbar.aura-topbar`: hamburguesa (`tb-burger`), reloj con hora y fecha (`tb-clock`, desde `lg`), pantalla completa y menú de usuario.
- Usuario: avatar **fijo** (S3 transmovi, con respaldo local), nombre y rol (`RolAccesoService.obtenerEtiquetaRol`).
- Menú: nombre y rol, "Perfil Usuario" → `/contacts/profile`, "Cerrar Sesión".
- Comentados en la plantilla: buscador, idioma, apps, notificaciones, ajustes.

### 6.3 Sidebar

- `menuItems = MENU` (sin filtro). MetisMenu, activación por `pathname`, scroll SimpleBar.
- Plantilla con `*ngIf="!item.permiso || hasPermission(item.permiso)"` en 3 niveles: **`permiso` no existe en `MenuItem` ni `hasPermission` en el componente** (nunca se evalúa).
- Colores: `.vertical-menu` `#0d121d`, `.navbar-brand-box` `#22252f`; items sin hijos `#ff1a5b`, subitems blancos; hover/activo `#e40041`; padre activo `#64001e`; fuente Poppins.
- Logos: `assets/images/icono.png` (sm), `logo.png` (lg dark), `fondo.png` (lg light).
- Iconos: clase base `bx` + nombre `uil-*`.

### 6.4 Footer y barra derecha

- Footer: "Copyright {año} © AuraNet. Todos los derechos reservados." (`#0d121d`, blanco, 0.9em).
- `rightsidebar` (Settings de Minible en inglés: Layout Mode, Width, Topbar, Sidebar Size/Color): **no se puede abrir** desde la UI actual.
- `horizontaltopbar`: demo Minible (usuario "Marcus", menú `MENUITEMS.*`).

---

## 7. Sistema visual

### 7.1 Paleta AuraNet

> Los valores hexadecimales de §7.1 a §7.5 son la referencia base. En diciembre de 2026 no se volvieron a medir uno por uno: si hay diferencia, manda `src/styles*.scss`.

| Token | Hex | Uso |
|---|---|---|
| Fondo base | `#0d121d` | topbar, sidebar, footer, banners, modales, SweetAlert |
| Caja logo / gray-900 | `#22252f` | |
| Acento primario | `#e40041` | botones primarios, iconos de título, foco, asteriscos |
| Acento rosa | `#ff1a5b` | iconos, enlaces, inactivo, pines de mapa |
| Rojo oscuro | `#64001e` / `#ab0033` | padre activo menú / selección paginador |
| Azul secundario | `#6a8cff` | iconos `.btn-title`, foco de inputs, halo login |
| Input sleek | `#1e2832` / borde `#8996af` | |
| Éxito botón form | `#1f7a4d` (hover `#239b63`) | `.btn-alt--success` |
| Confirmación Swal | `#3085d6` (cancel `#d33`) | |
| Activo pill | `#0f2e22` / `#1f5c45` / `#34d399` | `.estatus-activo` |
| Inactivo pill | `#2a0a14` / `#7a1330` / `#ff1a5b` | `.estatus-inactivo` |
| Texto Swal | título `#ffffff`, cuerpo `#c7c7c7` | |
| Minible primary | `#5b73e8` (`$blue`) | tema Bootstrap |
| Semánticos Minible | green `#34c38f`, cyan `#50a5f1`, yellow `#f1b44c`, red `#f46a6a` | modales, montos |

### 7.2 Tipografías

- **IBM Plex Sans** (Minible, cargada desde Google Fonts) = fuente base.
- **Poppins**: usada en sidebar, banners, botones, campos, select boxes, auth… **nunca se carga** (depende del sistema).
- **Russo One** (cifras de Tablero, Tablero de Sala, Bóveda, Turnos y modales), IBM Plex Mono y Barlow: solo se importan en `recarga.component.scss`. Mientras no se haya abierto el POS en la sesión, las cifras usan la fuente de respaldo.
- Iconos: Font Awesome 5 Free (empaquetado, `fas`), FA 4.3/4.7 (CDN), Unicons (`uil-*`), MDI, Boxicons, Dripicons, Material Icons.

### 7.3 Componentes CSS globales (`src/styles.scss`)

**Banner de título (todas las pantallas de negocio):**

```
div.container-fluid [@fadeInRight]
 └ .title-banner-card.shadow-sm   (#0d121d, radio 18px, padding 25px, Poppins)
    └ .title-banner-content
       ├ izquierda: .title-icon (#e40041, radio 12, sombra rgba(255,45,117,.4)) + h4.title-title + p.title-subtitle
       └ derecha: .title-actions → .title-tagline (span.line + texto) + .title-buttons
```

- `.btn-title` (radio 12, icono `#6a8cff`): `--primary` fondo `#e40041`; `--danger` borde `rgba(228,0,65,.45)` e icono `#e40041`; `--ghost` y `--secondary` en azul, definidos dentro de `.hm-admin`.
- `.btn-alt--success` `#1f7a4d`; `.btn-alt--cancel` `rgba(108,117,125,.25)`.
- **Campo sleek:** `label.field` → `span.field-label.text-white` → `div.input-sleek` (fondo `#1e2832`, borde inferior `#8996af`, icono `#e40041`) → `<i>` + `input.sleek-control` (texto `#fff`, placeholder `rgba(255,255,255,.45)`) + `span.sleek-line` (degradado `#6a8cff → #e40041` al foco).
- **`.dx-select-box-custom`** (50 px, fondo `rgba(13,18,29,.35)`, borde `rgba(108,117,125,.35)`, radio 14, padding izquierdo 44 px para icono FA en `#e40041`; foco `rgba(27,33,51,.65)` / borde `rgba(106,140,255,.7)`). Modificadores de icono: `-caja \f1b0`, `-monedero`/`-boveda \f555`, `-sala`/`-cliente \f1ad`, `-modulo \f3ed`, `-zona`/`-tipo-zona \f5fd`, `-tipo-caja \f466`, `-estatus \f205`, `-promocion-tipo \f06b`, `-turno \f017`, `-afiliado \f007`, `-tipo-id \f2c2`, `-sexo \f228`, `-es-principal \f005`, `-rol \f505`, `-maquina`/`-tipo-maquina \f1b9`, `-fabricante \f275`, `-moneda \f51e`.
- Overlays DevExtreme: `.dx-overlay-content` `rgba(13,18,29,.96)` + blur, `.dx-list-item` hover `rgba(228,0,65,.2)` / seleccionado `.3`, scrollbar `rgba(228,0,65,.55)`, `.dx-popup-wrapper { z-index:10000 }`, paginador seleccionado `#ab0033`.
- **`.btnAcciones`** (32×32, radio 8, `#1f2933`, icono `#cfd8e3`, hover `translateY(-2px)`), con color por id:

| id / clase | Fondo / borde / icono |
|---|---|
| `#actualizarButton` | `#1e293b` / `#334155` / `#60a5fa` |
| `#pinButton` (activar) | `#132e22` / `#1f4d3a` / `#34d399` |
| `#deleteButton` (desactivar) | `#3a0d1a` / `#7a1330` / `#ff1a5b` |
| `#mapButton` | `#2a1e0d` / `#4a3419` / `#f59e0b` |
| `#resumenButton` | icono `#8b5cf6` |
| `#historialButton` | icono `#0ea5e9` |
| `#bovedaAbiertaSalaButton` | `#1a2e1a` / icono `#4ade80` |
| `#eliminarTesoreriaButton` | `#2a0d0d` / icono `#ef4444` |
| `#cambiarEstatusButton` | `#2a0d1a` / `#5c1930` / `#f472b6` |
| `#reemplazarMonederoButton` | `#1e0d2a` / `#3d195c` / `#a855f7` |
| `#historialMonederoButton` | `#0d1e2a` / `#193d5c` / `#22d3ee` |
| `--monederos-consultar-saldo-grid` | `#0c1528` / `#1e3a8a` / `#93c5fd` |
| `--turno-detalle` / `--turno-resumen` / `--turno-movimientos` | `#a78bfa` / `#d946ef` / `#f87171` |
| `#reponerButton` / `#retirarButton` / `#suspenderTurnoButton` / `#corteParcialButton` | `#84cc16` / `#eab308` / `#94a3b8` / `#0ea5e9` |

- **Modales `.modal-holder`**: `.modal-content` `#0d121d`, borde `rgba(255,255,255,.1)`, radio 12; `.btn-close` invertido; `.modal-accion-header--*` con barra lateral de color (close `#f46a6a`, reponer/cargar `#34c38f`, retirar/descargar `#f1b44c`, estatus/consultar `#50a5f1`, abrir-turno `#34c38f`, cerrar-turno `#f1b44c`, reponer-turno `#20c997`, retirar-turno `#6f42c1`, suspender `#6c757d`, resumen-turno `#17a2b8`, movimientos-turno `#fd7e14`).
- **`.form-indication`**: `#50a5f1`, `--warning` `#f1b44c`, `--info` `#17a2b8`.
- Botones POS/turnos: abrir `#00acc1`, cerrar `#ff6d00`, descargar `#7c4dff`, consultar `#2979ff`, reponer `#00c853`, retirar `#ff9800`, suspender `#c62828`, reactivar `#009688`, corte `#673ab7`.

### 7.4 Tooltips `.aura-tooltip`

`.tooltip-inner` fondo `rgba(13,18,29,.98)`, texto `rgba(255,255,255,.95)`, borde `rgba(228,0,65,.55)`, peso 700, barra lateral de 3 px (`#e40041 → rgba(255,26,91,.55)`), brillo diagonal; flechas del color del fondo.

### 7.5 SweetAlert2 (convenciones observadas)

- Fondo `#0d121d`, confirmar `#3085d6`. Confirmación: `warning`, "Confirmar"/"Cancelar", cancelar `#d33`.
- Títulos en Title Case con signos: "¡Operación Exitosa!", "¡Faltan Campos Obligatorios!", "¡Error!", "¡Ops!", "¡Atención!".
- Campos faltantes: renglones `.sw-falta[data-campo]` que llevan al campo (`ir-a-campo.ts`).
- Acceso denegado: `RolAccesoService` con tarjetas "Tu Rol Actual:" y "Rol(es) Que Pueden Hacerlo:".
- Excepción: dashboard y perfil confirman con `#e40041`.

### 7.6 Hojas globales adicionales

| Archivo | Qué contiene |
|---|---|
| `styles-inputs-v2.scss` | Campos, selectores y casillas actuales |
| `styles-boveda.scss` | Bóveda y sus modales |
| `styles-sin-negrita.scss` | Quita negritas heredadas |

Los modales de operación usan `windowClass: 'modal-holder modal-<accion> am-win'` y piezas `am-*` (`am-btn`, `am-hint`, `am-sub`). Los listados administrativos viven bajo `.hm-admin`.

---

## 8. Animaciones

> La tabla reúne las principales. El rediseño agregó más keyframes por componente, con prefijo propio (`aa-` acceso, `ts-` Tablero de Sala, `vip-` POS, `am*` modales, `acn*`/`acb*` cumpleaños, `pw-` contraseña, `sf-`/`mfa-` segundo factor).

| Trigger / keyframe | Definición | Uso |
|---|---|---|
| `fadeInRight` (`core/fade-in-right.animation.ts`) | `:enter` `translateX(40px)`, opacity 0 → 0, 1 en `650ms cubic-bezier(0.4,0,0.2,1)` | Contenedor raíz de todas las pantallas de negocio y perfil |
| `slideDownFade` (`core/slide-down-fade.animation.ts`) | `:enter` opacity 0, `translateY(-15px)`, maxHeight 0 → 500px en `0.5s cubic-bezier(0.34,1.56,0.64,1)`; `:leave` 0.3s ease-in | POS (detalles, comprobante), perfil (panel contraseña) |
| `staggerFadeIn` | `query('.info-row')` stagger 100ms | registrado en recarga, sin uso |
| `previewModal` (`core/modal-animation.ts`) | `:enter` `scale(0.96) translateY(20px)` → normal 260ms; `:leave` 200ms | Modal de previsualización de documentos (clientes) |
| `hintSwap` (`core/animation-text.ts`) | 180ms | sin uso (replicado como keyframe CSS en usuarios/clientes) |
| `promoTabPanel` / `turnoTabPanel` | `* => *` opacity 0, `translateY(10px)` → 1, 0 en `260ms cubic-bezier(0.33,1,0.68,1)` | Pestañas de monederos, tesorería, promociones / turnos |
| `fadeOnChange`, `fadeInOut` | 160/120ms | signup |
| CSS `pulse-icon` | scale 1→1.05, 2s | icono del modal de mapa (salas) |
| CSS `pulse` | opacidad, 2s | placeholder de turnos en abrir-bóveda |
| CSS afiliados | `heroPulse`, `heroBadgePop`, `heroTitleFloat`, `confettiBurst`, `heroStarTwinkle`, `heroCountPulse`, `heroTodayBorder`, `heroTodayTitle`, `birthdayCardPulse`, `birthdayShine`, `birthdayChipPulse` | Panel de cumpleañeros |
| CSS POS | `vtScanSlide`, `vtTickerScroll`, `vtNeonPulse`, `vtCursorBlink`, `vtStepSlide`, `vtFirePulse`, `vtAccentPulse`, `vtShimmer` (+ `vtGoldSpin`, `vtOrnSpin`, `vtLogoPulse` sin uso) | Recarga |
| CSS dashboard | `dashPulse` 2s | punto pulsante |
| CSS perfil | `pulse-ring` 2s | anillo del avatar |
| CSS login | `slideUpFade 0.7s` | tarjeta de login |
| CSS usuarios/clientes | `hintSwap` 180ms | pista de contraseña |

---

## 9. Patrones transversales

### 9.1 Listado con `dx-data-grid` (patrón base)

- `CustomStore({ key: 'id', load })`: `take` 20, `page = floor(skip/take)+1`, `servicio.obtenerXData(page, take)`; lee `resp.data` y `resp.paginated.{total,page,lastPage}`.
- **Búsqueda y filtros sobre la página cargada:** los 12 listados administrativos usan `[remoteOperations]="{ paging: true, filtering: true }"` y `aplicarFiltroLocal(filas, loadOptions)`. No se envían filtros a la API (decisión tomada).
- `onCellPrepared = celdaVacia` pone `--` en celdas vacías; `LOOKUP_ESTATUS` da el filtro de estatus.
- `showColumnLines=false`, `showRowLines=true`, `showBorders`, `rowAlternationEnabled`. Excepciones: **Bóveda, Turnos, Transacciones y Promociones** conservan `showColumnLines=true`, filtro anterior y `Sin registro` como vacío.
- Cabecera: Nuevo (`agregar()`), Contraer Grid (`toggleExpandGroups()`), Restablecer (`limpiarCampos()`), y tarjetas `app-stat-card`.
- Acciones: `.btnAcciones` con `ngbTooltip`. Estatus: `.estatus-activo` / `.estatus-inactivo`.
- Exportación desactivada en todos.

### 9.2 Activar / desactivar

1. Confirmación "¡Activar!" / "¡Desactivar!".
2. `CargandoGlobal.mostrar('Activando')` y `servicio.updateEstatus(id, 1|0)` (PATCH, texto).
3. Éxito: `alertaTrasCargando("¡Confirmación Realizada!")` y recarga del listado.
4. Error: `alertaTrasCargando` con `mensajeError(error, …)`.

### 9.3 Formulario de alta/edición

- Reactive Forms; la misma pantalla edita leyendo `:idX` de la ruta.
- Inválido: alerta con lista de campos (`FormularioValidacionSwalService` o el mismo marcado `.sw-falta`). Excepciones con mensaje genérico: Máquinas y Monederos.
- **Vista previa** (`app-form-preview`, bandera `previewConfirmado`): Clientes, Usuarios, Zonas, Salas, Cajas, Afiliados, Monederos.
- Guardar: `CargandoGlobal.mostrar('Guardando')` → petición → éxito: navega al listado y `alertaTrasCargando("¡Operación Exitosa!")`; error: `alertaTrasCargando` con el mensaje y se queda en el formulario.
- **Aún sin cargando global:** Bóveda, Abrir Bóveda, Turnos, POS, cierre manual de sesión, traspaso de monedero y acciones de seguridad (contraseña, 2FA, PIN, RB) usan Swal directo.

### 9.4 Uploader de archivos a S3 (`.pf-uploader`)

- Subida inmediata con `UsuariosService.uploadFile` → `POST /s3/upload` (FormData `file`, `folder`, `idModule`); URL de `res.url ?? res.Location ?? res.data.url`.

| Pantalla | `folder` | `idModule` | Archivos (límite) |
|---|---|---|---|
| Clientes | `clientes` | `1` | Logotipo (5 MB, 707×353 px); Constancia, Comprobante y Acta (3 MB, **obligatorios**) |
| Usuarios | `usuarios` | `2` | Foto (3 MB) |
| Salas | `salas` | `6` | Logotipo (3 MB), Licencia (5 MB), planos (3 MB) |
| Afiliados | `afiliados` | `6` | Identificación y foto (5 MB) |
| Máquinas | `maquinas` | `8` | Imagen e icono (5 MB) |

### 9.5 Montos (`shared/utils/monto-input-formato.util.ts`)

Dos formas vigentes:

1. **Directiva `appMonto`** (preferida): `<input formControlName="monto" type="text" appMonto>` o `appMonto="porcentaje"`. Formatea mientras se escribe y el formulario recibe el número o `null`.
2. **Utilidad `aplicarMontoInputEnCampo` / `aplicarMontoBlurEnCampo`**: input sin `formControlName`. Sigue en cajas, monederos, bóveda, turnos y cierre manual.

Máximo 2 decimales y sin negativos (`dosDecimales`). El POS conserva su propia máscara en la carga.

### 9.6 Fechas

- `dx-date-box type="date"`, `displayFormat` y `dateSerializationFormat` `yyyy-MM-dd`, `[inputAttr]="dateBoxAttr('campo')"` con `dxDateBoxInputAttr` (anti-autocompletado de Chrome). Usado en salas, máquinas y bloqueo de afiliados.
- `input type="date"` nativo en afiliados (nacimiento/vigencia), dashboard, promociones, tesorería (agregar).

### 9.7 Cascadas y cliente por defecto

- Cliente → salas (`GET /salas/by-cliente/{id}`) → zonas (`GET /zonas/by-sala/{id}`) en zonas y máquinas; sala en solo lectura hasta elegir cliente.
- `RolAccesoService.obtenerIdClientePorDefectoFormulario()` precarga `idCliente` en altas (salas, zonas, máquinas); no aplica a SA (1) ni Dev (2).
- Cajas no tiene cascada: muestra las zonas de `/zonas/list` sin filtrar por la sala elegida.

---

## 10. Roles y permisos

### 10.1 Qué existe

| Mecanismo | Estado |
|---|---|
| `AuthGuard` | Solo verifica sesión |
| `RolAccesoService` | **Único control por rol activo**, en acciones concretas |
| `sessionStorage.permissions`, `HasPermissionDirective`, `ngx-permissions`, `permiso.enum.ts` | Existen, **sin efecto** en la UI |
| Menú | Sin filtrar; la plantilla menciona `permiso` y `hasPermission`, que no existen |

### 10.2 Catálogo de roles (`ROLES_CATALOGO`)

`'1'` SA · `'2'` Dev · `'3'` Cliente · `'4'` Administrador · `'5'` Gerente · `'6'` **Jefe de Sala** · `'7'` Cajero · `'8'` **Técnico**.

### 10.3 Acciones (`AccionConControlRol`) y dónde se validan

| Acción | Roles | Dónde se valida |
|---|---|---|
| `gestionarCajasCliente` | 3 | agregar-caja (usa `esPerfilClienteLogueado()`) |
| `registrarAfiliado` | 5, 6, 7 | agregar-afiliado, antes de la vista previa |
| `actualizarNivelVipAfiliado` | 5 | lista-afiliados |
| `verCumpleanerosAfiliados` | 1–4 | lista-afiliados |
| `bloquearAfiliado` | 5, 6 | lista-afiliados (bloquear y desbloquear) |
| `registrarAutoexclusionAfiliado` | 5, 6, 7 | lista-afiliados |
| `cancelarAutoexclusionAfiliado` | 5, 6 | lista-afiliados |
| `abrirTesoreriaDelDia` | 5, 6 | lista-tesoreria y abrir-boveda |
| `cerrarTesoreriaDelDia` | 5, 6 | lista-tesoreria: cerrar, **reponer y retirar** |
| `reponerEfectivoTurno`, `retirarEfectivoTurno`, `suspenderTurno`, `reactivarTurno` | 5, 6 | lista-turnos |
| `corteParcialTurno` | 7 | lista-turnos |
| `abrirTurno`, `cerrarTurnoPropio` | 7 | POS, en modales **sin botón** |
| `cerrarTurnoForzado` | 5 | elige el tipo de cierre en lista-tesoreria, lista-turnos y POS |
| `registrarPromocion` | 1, 2, 4, 5 | agregar-promocion (alta y edición) |
| `descargarEfectivoMonedero` | 7 | lista-monederos y POS |
| `traspasoMonedero`, `reemplazarMonedero` | 7 | lista-monederos, al abrir |
| `cambiarEstatusMonedero` | 5, 6 | lista-monederos, al abrir |
| `ajustarSaldoMonedero` | 5 | lista-monederos |
| `vincularTelefonoMonedero` | 7 | lista-monederos |
| `revocarTelefonoMonedero` | 5 | lista-monederos |
| `gestionarUsuarios` | 1, 3, 4, 5 | `AccionesSeguridadService`: reiniciar contraseña y 2FA |
| `exigirPinSala` | 5 | `AccionesSeguridadService` |
| `enrolarRb` | 5, 8 | `AccionesSeguridadService` |
| `verDashboardSala` | 1–6 | operacion-sala |
| `cierreManualSesion` | 5 | operacion-sala |
| `verBitacora` (1–5), `cargarMonedero` (7), `gestionarMonedero` (5–7), `retirarTesoreria` (5), `otorgarBonoVentanilla` (5–7), `gestionarBonosAvanzado` (5), `canjearPuntos` (7) | — | **Definidas, sin uso en ninguna pantalla** |

Guardar salas usa `esPerfilClienteLogueado()` y `mostrarAccesoSoloPerfilCliente('sucursales')`.

Helpers: `validar(accion)` (alerta y devuelve boolean), `puede(accion)`, `puedeRealizarAccion(accion, rol)`, `mostrarAccesoDenegado(accion)`, `obtenerEtiquetaRol`, `obtenerRolUsuarioLogueado`, `obtenerIdSalaSesion`, `esUsuarioDeSala` (5–8), `obtenerIdClientePorDefectoFormulario`, `esPerfilClienteLogueado`.

### 10.4 Acciones sin control de rol (estado actual)

Módulos, permisos, roles y clientes; crear y editar usuarios; bitácora; zonas, máquinas y distribución; activar/desactivar; alta y edición de monederos; eliminar bóveda; **carga en el POS**; otorgar, pausar, eliminar, convertir y cancelar promociones; transacciones; dashboard (cualquier cliente); monitoreo. En esos casos decide la API.

---

## 11. Módulos de negocio

### 11.1 Tablero — `/dashboard`

- `DefaultComponent`. Saludo, ingreso bruto con contador animado, ingreso neto, jugadores activos, pago a jugadores; tarjetas de flujo neto, apuestas contra premios, bonos y sesiones; tendencia (`dx-chart`), máquinas estrella (top 5) y promociones por estatus.
- `filterForm` { fechaInicio, fechaFin, idCliente }: inicia en semana actual. `filtro`: 0 manual, 1 hoy, 2 semana, 3 mes.
- `cargarClientes()` (`/clientes/list`), `resolverIdCliente()` (sesión, si no **1**), `cargarKpis()` (`POST /dashboard/kpis`).
- Modelo: `dashboard-kpis.model.ts`.

### 11.2 Módulos — `/modulos`

- Form `moduloForm`: `nombre`, `descripcion` [required]. Sin vista previa.
- API: `GET /modulos/{page}/{size}`, `/modulos/list`, `POST`, `GET|PUT|DELETE /modulos/{id}`, `PATCH /modulos/{id}/estatus`.
- `actualizar()` no hace `return` tras la alerta de inválido.

### 11.3 Permisos — `/permisos`

- Form `permisoForm`: `idModulo`, `nombre`, `descripcion` [required]. Sin vista previa. Mismo hallazgo en `actualizar()`.
- API: `GET /permisos/{page}/{size}`, `/permisos/permisosAgrupados`, `POST`, `GET|PUT|DELETE /permisos/{id}`, `PATCH /permisos/{id}/estatus`.

### 11.4 Roles — `/roles`

- Form `rolForm`: `nombre`, `descripcion` [required]. Sin vista previa. Mismo hallazgo en `actualizar()`.
- API: `GET /roles/{page}/{size}`, `/roles/list`, `POST`, `GET|PUT|DELETE /roles/{id}`, `PATCH /roles/estatus/{id}`.

### 11.5 Usuarios — `/usuarios`

- Columnas: Acciones, Imagen, Nombre, Teléfono, Correo, Cliente, Rol, Estatus (`keyExpr 'Id'`).
- Acciones propias: Reiniciar Contraseña (`POST /usuarios/{id}/reiniciar-contrasena`) y Reiniciar Segundo Factor (`POST /usuarios/{id}/segundo-factor/reiniciar`), vía `AccionesSeguridadService`.

| Control | Validadores |
|---|---|
| nombre, telefono (10), idCliente | required |
| userName | required, email (solo alta) |
| passwordHash / confirmPassword | required (solo alta), con requisitos en vivo |
| apellidos, idRol, idSala, fotoPerfil, permisosIds | — (sin permisos: "¡Faltan Permisos!") |

- Permisos: tarjetas por módulo con interruptor y chips (`GET /permisos/permisosAgrupados`). Con vista previa.

### 11.6 Bitácora — `/bitacora`

- Columnas: Módulo, Acción (CREATE/UPDATE/DELETE traducidas), Usuario, Descripción, Fecha en hora local.
- API: `GET /bitacora/{page}/{size}`, `GET /usuarios/list`. No valida `verBitacora`.

### 11.7 Clientes — `/clientes`

- Columnas: Acciones, Logotipo, Documentos (visor), Nombre, Teléfono, RFC, Correo, Tipo Persona, Estatus.
- Form en 4 secciones: General (`idPadre`, `rfc`, `tipoPersona` 1 física / 2 moral, nombres, teléfono, correo, sitio web), Dirección, Encargado, Documentos (constancia, comprobante y acta **obligatorios**). Con vista previa.
- `rfc`: `maxlength` y `minlength` **12** en el HTML. Al editar se omite si no cambió.
- API: `GET /clientes/list`, `/clientes/{page}/{size}`, `/clientes/{id}`, `POST`, **`PUT /clientes/{id}`**, `PATCH /clientes/estatus/{id}`, `DELETE`.

### 11.8 Salas — `/salas`

- Acciones: Editar, Exigir PIN (`PATCH /salas/{id}/exige-pin { exigePin }`), Distribución, Mapa, Activar/Desactivar. Tiene columna Estatus.
- Form `salaForm`: solo `idCliente` obligatorio; `pais` fijo `'MEX'`; coordenadas con 8 decimales.
- Flujo: `submit()` → mapa → rol Cliente → vista previa → guardar → listado → alerta → "¿Configurar Distribución?" ("Ir a Distribución" / "Más Tarde").
- API: `/salas/*`, `/layout/mapa/{idSala}`, `/catmonedas/list`, `/catestatuslicencia/list`.

### 11.9 Distribución de sala (editor de plano) — `/salas/distribucion/:idSala`

- `DistribucionSalaComponent extends AgregarZonaComponent`, con `modoDistribucionSala = true`.
- Carga: `GET /salas/{id}`, `/maquinas/by-sala/{id}`, `/zonas/by-sala/{id}`, `/layout/mapa/{id}`.
- Catálogo con pestañas Máquinas / Zonas (Colocar, En el Plano); lienzo con zoom, arrastre, asas de zona, minimapa y Limpiar Plano.
- Guardar: `PATCH /layout/mapa/{idSala} { areaPoligonoJson }` y vuelve a `/salas`. Persiste `id,x,y` de máquina e `id,x,y,w,h` de zona; las máquinas fuera de zona van en `maquinasSinZona`.

### 11.10 Zonas — `/zonas`

- Form `zonaForm`: `nombre`, `idTipoZona`, `idCliente`, `idSala` (cascada), `anchoMetros`, `altoMetros` [required]; resto opcional. Vista previa en forma de plano.
- Payload sin `idCliente`. API: `/zonas/*`, `/cattiposzona/list`.

### 11.11 Máquinas — `/maquinas`

- Obligatorios: `numeroSerie`, `idTipoMaquina`, `idFabricante`, `idEstatusMaquina`, `idCliente`, `idSala`. Inválido: alerta genérica "¡Campos incompletos!". Sin vista previa.
- RB: `POST /maquinas/{id}/rb/codigo-enrolamiento` (`codigo`, `venceEn`) y `/rb/revocar` (`revocados`).
- API: `/maquinas/*`, `/cattiposmaquina/list`, `/catfabricantes/list`, `/catestatusmaquina/list`.

### 11.12 Cajas — `/cajas`

- Columna Estatus de Caja (pill por código, sin `dataField`) además de Estatus.
- Form `cajaForm`: `idSala`, `idZona`, `codigo`, `nombre`, `idTipoCaja` [required]; `limiteEfectivo`, `requiereArqueo`, `descripcion`.
- Guardar: valida → rol Cliente → vista previa → `POST /cajas` / `PATCH /cajas/{id}`. `idEstatusCaja` por defecto se envía siempre, también al editar.

### 11.13 Afiliados — `/afiliados`

- Modos del listado: `paginado | inactivos | cumpleaneros | buscar` (este último sin botón).
- Modales: Resumen (Actividad, Promociones, Juego Responsable), Monederos, Cumpleañeros, Bloquear, Autoexclusión (≥30 días), Nivel VIP; Filtros sin botón.
- Form: `idSala`, `idTipoIdentificacion`, `numeroIdentificacion`, `nombre`, `apellidoPaterno`, `fechaNacimiento`, `sexo`, `idEstatusAfiliado` [required]. Flujo: rol → vista previa → guardar; al editar no se envía `idSala`.

### 11.14 Monederos — `/monederos`

- Centro de Operaciones: **Consultas Y Ajustes** (Consultar Saldo, Monederos por Afiliado, Ajustar, ver todos los estatus) y **Movimientos De Saldo** (Descargar, Traspasar).
- Columnas: Acciones, Número Monedero, Estatus Monedero, Código RFID, Alias, Afiliado, Es Principal, PIN, Estatus.
- Acciones por fila: Editar, Historial, Consultar Saldo, Cambiar Estatus (ids 1, 3, 4, 6, sin el actual; doble confirmación en Cancelado), Monedero Digital, Reemplazar (`transferirSaldo: true` siempre).
- Ajuste: `AJUSTE_REQUIERE_AUTORIZACION` muestra la segunda autorización; `CODIGO_2FA_REQUERIDO` pide además el código.
- PIN: `PinSalaService.exigePin()` hace obligatorio el PIN en descarga, traspaso y reemplazo; se limpia tras cada intento.
- Form: `idAfiliado`, `numeroMonedero` [required], `codigoRFID`, `esPrincipal`, `alias`, `pin` (4–6). Estatus inicial 1. La edición solo envía número, RFID, principal, alias y PIN.
- Modal Cargar sin botón.

### 11.15 Bóveda (tesorería) — `/tesoreria`

- Centro de Operaciones: **Apertura Y Cierre** (Abrir, Cerrar) y **Efectivo En Bóveda** (Reponer, Retirar).
- Columnas: Acciones, Estatus Bóveda, Sala, Fecha, Fondo Inicial, Saldo Actual (`GET /ledger/saldo/tesoreria/{id}` por bóveda abierta), Fondo Contado, aperturas y cierres, Estatus.
- Acciones: Bóveda Abierta de la Sala, Resumen, Historial (signo por `entraBoveda`, con deducción por tipo si la API no lo manda), Eliminar (sin rol).
- `bovedaCaducada()`: abierta con fecha anterior a hoy; excluida de Reponer y Retirar.
- **Cerrar:** lista de bóvedas abiertas con sus turnos; los turnos se cierran dentro del modal (`cerrar-forzado` si el rol es 5, si no `cerrar`); después se propone el saldo esperado como conteo.
- **Abrir** (`abrir-boveda`): asistente de 4 pasos (Sala, Dinero, Cajas, Revisa). Cajas con estatus 1, 2, 5 o DISPONIBLE de la sala; al menos un turno.

### 11.16 Ap. Turnos — `/turnos`

- Pestañas: **Mi Turno Y Activos**, **Efectivo En Caja** (Reponer, Retirar), **Suspender Y Reactivar**, **Corte Y Reporte**. Ya **no** hay pestaña ni botones de apertura y cierre; los modales siguen en la plantilla.
- Columnas: Acciones (Detalle, Resumen, Movimientos), Estatus Turno, Cliente, Caja, Bóveda, Fondo Inicial, Último Movimiento, Fondo Actual, Fondo Cierre, Fondo Contado, Diferencia, fechas, Ops, Usuario, Estatus.
- Cada página consulta además `/pos/turnos/activos` y `/pos/turnos/movimientos/{id}` por renglón (hasta 21 peticiones extra).
- Las cajas de los modales salen de turnos activos; Reactivar toma las suspendidas de la página cargada.
- Métodos sin botón: abrir/cerrar turno, filtros avanzados, saldo de caja y las variantes "desde fila".

### 11.16 bis. Tablero de Sala — `/tablero-sala`

- `OperacionSalaComponent`: valida `verDashboardSala`, `GET /dashboard/sala` al entrar y cada 60 s. Montos en **centavos**.
- Total = cajas + bóveda + máquinas; dona con `conic-gradient`; descuadres = turnos y bóvedas con `cuadra = false`.
- Cierre manual: `POST /sesiones-juego/{id}/cierre-manual { motivo (≥5), montoRetiradoCentavos }`.

### 11.17 Transacciones — `/transacciones`

- Solo lectura. Columnas con `cellTemplate` y **sin `dataField`**: Monto, Contexto, Origen, Destino, Usuario, Fecha, Tipo Movimiento, Tipo Saldo, Concepto, UUID (+ ocultas).
- API: `GET /ledger/{page}/{limit}`.

### 11.18 POS — `/recarga`

- Una pantalla con dos lados: **01 Jugador** (tarjeta del monedero, selector, QR, caja) y **02 Monto** (máscara propia, fichas 100 a 5K, resumen).
- Cajas: las de `GET /pos/turnos/activos`, completadas con `/cajas/list`.
- QR: `AccionesSeguridadService.leerQrMonedero()` → `POST /pos/monedero-digital/resolver`.
- Carga: `POST /pos/monederos/cargar { idCaja, idMonedero, monto }` → alerta → `/transacciones`. No valida rol y el error usa `error.error` en lugar de `mensajeError`.
- 4 modales completos sin botón: abrir turno, cerrar turno (propio o forzado), descargar, consultar saldo. Estilos en `recarga.component.scss` y `recarga-pos.scss`.

### 11.19 Promociones — `/promociones`

- Grupos: **Catálogo** (Todas, Activas, Pausadas) y **Bonos Otorgados** (Por Jugador, Por Vencer, Por Convertir, Reporte).
- Estado calculado en el front: Pausada (`activa=0`), Vencida (`fechaFin`), Programada (`fechaInicio`), Activa.
- Acciones de catálogo: Editar, Detalle, Otorgar (uno o varios), Pausar/Activar, Eliminar. De bono: Rollover, Convertir, Cancelar.
- Form: `codigo` (3–30), `nombre` (3–100), porcentaje (1–500) o monto fijo, `multiplicadorRollover` (1–100), `diasParaCompletar` (1–365), `codigoPromo` (3–50 si se pide); `tipoNombre` libre con sugerencias; `idSalas` múltiple. Ejemplo en vivo con carga de $1,000. Sin vista previa.

### 11.20 Monitoreo — `/monitoreo`

- Datos **reales** de `GET /salas/list`. Filtros por licencia (Vigente >30 días, Por Vencer ≤30, Vencida, Sin) y Sin Ubicación; buscador por sala, cliente, ciudad o dirección.
- Google Maps nativo con globos `OverlayView`, boleto de detalle, cambio de estilo y "Cómo Llegar" (Google Maps en otra pestaña).

### 11.21 Perfil — `/contacts/profile`

- Información, actividad y seguridad. `nivelSeguridad`: 50 + 40 (2FA activo) + 10 (más de 2 códigos).
- Contraseña: `PATCH /usuarios/actualizar/contrasena/{id} { passwordActual, passwordNueva, passwordNuevaConfirmacion }`; requisitos en vivo.
- Segundo factor: `AccionesSeguridadService.gestionarSegundoFactorPerfil`. Imagen fija.

### 11.22 Cajero — `/cajero` (fuera del menú)

- Grid agrupado por ubicación con tickets **mock** (`cajero.service.ts`), tarjetas móviles (375–428 px), panel de pago (Efectivo, Tarjeta, Transferencia, Mixto) con valores de demostración y bloque "DTO" de depuración.

---

## 12. Gráficas

| Dónde | Librería | Datos |
|---|---|---|
| Tablero, "Tendencia de la Sala" | DevExtreme `dx-chart` | `POST /dashboard/kpis` → `tendencias.ingresos` |
| Tablero de Sala (reparto) y Promociones (reporte) | CSS `conic-gradient` | `/dashboard/sala`, `/promociones/reporte` |
| `/charts/*` (demos) | ApexCharts, Chart.js, ECharts, Chartist | fijos |

---

## 13. Mapas

| Dónde | Tecnología | Detalle |
|---|---|---|
| Salas: ver ubicación / seleccionar ubicación | Google Maps JS nativo dentro de SweetAlert | centro por defecto CDMX `19.4326, -99.1332`; zoom 15 (ver) / 13 (seleccionar); POIs ocultos; pin SVG `#ff1a5b` 48×64 con `DROP`; marcador arrastrable; coordenadas a 8 decimales |
| Monitoreo | Google Maps JS nativo | UI deshabilitada salvo zoom; marcadores con imagen según la licencia (`PIN[s.licencia]`); `OverlayView` como tooltip; cambio de estilo de mapa; `fitBounds` |
| `/maps/google` (demo) | `@angular/google-maps` | París, marcadores Eiffel/Louvre/Notre-Dame |
| `/maps/leaflet` (demo) | Leaflet + tiles Mapbox/OSM | token Mapbox de la plantilla |

El script de Google Maps se carga una sola vez desde `main.ts`; los componentes esperan `window.google.maps` con reintentos por `setTimeout`.

---

## 14. Servicios `shared/services`

### 14.1 En uso por el negocio

| Servicio (clase) | Dominio |
|---|---|
| `afiliados`, `afiliados-estatus` | Afiliados |
| `bitacora` | Bitácora |
| `cajas` (`CajasService`) | Cajas |
| `clientes` (`ClientesService`) | Clientes |
| `dashboard` (`DashboardService`) | KPIs |
| `maquinas` (`MaquinasService`) | Máquinas y RB |
| `modulos`, `permisos`, `roles` | Catálogos de acceso |
| `monederos` (`MonederosServices`) | Monederos, POS de monederos y digital |
| `operacion-sala` (`OperacionSalaService`) | Tablero de Sala y cierre manual |
| `promociones` (`PromocionesService`) | Promociones y bonos |
| `salas` (`SalaService`) | Salas, layout, PIN y catálogos |
| `segundo-factor` (`SegundoFactorService`) | 2FA de la cuenta |
| `tesoreria` (`TesoreriaService`) | Bóveda |
| `transacciones` (`TransaccionesService`) | Ledger |
| `turnos`, `turnos-activos-descarga-monedero` | Turnos |
| `usuario` (`UsuariosService`) | Usuarios, S3, contraseñas |
| `zona` (`ZonaService`) | Zonas |
| `rol-acceso`, `acciones-seguridad`, `pin-sala`, `formulario-validacion-swal` | Apoyo a la UI |

### 14.2 Sin uso / legado (Transmovi)

`vehiculos`, `derroteros`, `dispositivos`, `dispositivobluevox`, `instalaciones`, `operadores`, `rutas`, `viajes`, `talleres`, `verificaciones`, `incidentes`, `mat-combustible`, `mat-kilometraje`, `mat-vehicular`, `cat-combustible`, `cat-referenciaServicio`, `tarifa`, `regiones`, `posiciones`, `monitoreo`, `turnos-activos`, `bitacora-conteo`. `pasajeros` solo lo usan afiliación y verificación de cuenta.

---

## 15. Páginas demo de la plantilla Minible

Rutas presentes (no son núcleo del producto): `calendar`, `chat`, `file-manager`, `dashboards/*`, `ecommerce/*`, `email/*`, `invoices/*`, `contacts/list|grid`, `pages/*` (utility), `ui/*`, `form/*`, `tables/*`, `charts/*`, `icons/*`, `maps/google|leaflet`, y extrapages (`/pages/maintenance`, `comingsoon`, `404`, `500`, `login-1`, `register-1`, `recoverpwd-1`, `lock-screen-1`). Usan `app-page-title`, datos fijos y textos en inglés.

---

## 16. Hallazgos y deuda técnica observada

> Se documentan como estado actual. **No se corrigen** salvo que se pida explícitamente (ver contrato §2).

**Operación**
1. **Sin botones para abrir ni cerrar turno** en Ap. Turnos ni en el POS: solo se abren con la bóveda y se cierran al cerrarla. `cerrarTesoreriaDelDia` es de 5 y 6, así que el Cajero no puede cerrar su turno desde el front.
2. POS: no valida `cargarMonedero` y muestra `error.error` en lugar del mensaje homologado.
3. Reactivar turno solo ve los suspendidos de la página cargada.
4. Turnos hace una petición de movimientos por renglón en cada página.

**Permisos y roles**
5. Menú sin filtro; `hasPermission`/`permiso` inexistentes; `ngx-permissions` sin cargar.
6. Siete acciones de rol definidas y sin usar (§10.3), entre ellas `verBitacora` y las de bonos. `CAMBIOS_ESPECIFICACION_FRONT.md` da por restringida la Bitácora, pero la pantalla no lo valida.
7. Retirar bóveda usa `cerrarTesoreriaDelDia` (5, 6) y no `retirarTesoreria` (5). Eliminar bóveda no valida rol.
8. Textos contra la regla `aura-ui-permisos`: monederos ("solo Gerente") y tres alertas de afiliados ("según el servidor").

**Grids**
9. Transacciones sin `dataField`: filtros y agrupación sin efecto.
10. Bóveda, Turnos, Transacciones y Promociones aún no tienen el estilo de grid homologado.
11. `<dxo-pager>` duplicado en varios listados.

**Formularios**
12. `actualizar()` de módulos, permisos y roles envía aunque el formulario sea inválido.
13. RFC de cliente limitado a 12 caracteres.
14. Cajas reenvía el estatus por defecto al editar.
15. Distribución no guarda rotación ni nombre.
16. Bóveda, Turnos, POS y acciones de seguridad no usan el cargando global.

**Otros**
17. `/lealtad` en el menú sin ruta; sin ruta comodín; id de menú 27 duplicado.
18. Pantallas sin enlace: `abrir-turno`, `agregar-tesoreria`, `cajero` (datos de ejemplo).
19. Avatar fijo en topbar y perfil (S3 transmovi).
20. `::ng-deep` sin `:host` en transacciones y recarga.
21. Textos dañados en `lista-turnos.component.ts`: "informaci?n" (869) y "v?lida" (1933).
22. `logout()` recarga antes de limpiar la sesión.
23. La clave de Google Maps llega al navegador (es inevitable): debe estar restringida por dominio en Google Cloud.
24. Cajas permite elegir una zona que no es de la sala seleccionada.
25. Russo One solo se carga al abrir el POS (§7.2).
26. La API de promociones y bóveda tiene cambios que, según `CAMBIOS_BACK.md`, no estaban en producción.

**Resuelto desde septiembre:** hojas SCSS inexistentes, monitoreo con datos fijos, errores `[object Object]` en los módulos administrativos, máquinas fuera de zona que se perdían, descarga con cuerpos distintos (`idTurnoCaja`) y promociones sin edición.
