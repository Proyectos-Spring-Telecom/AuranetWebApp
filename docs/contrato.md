# AuraNet — Contrato del frontend

Normas y contrato técnico del frontend AuraNet (diciembre 2026): cómo se construyen vistas, formularios, grids, modales, estilos, validaciones y control de roles, y qué endpoints consume hoy la aplicación con sus payloads. Complementa **`docs/contexto.md`** (estado y detalle técnico de cada módulo) y **`docs/como-funciona.md`** (cómo funciona cada módulo, paso a paso, y registro de cambios).

Base API: `environment.API_SECURITY` = `https://auran3t.mx/api` (dev y prod). Swagger backend: `https://auran3t.mx/api/docs`, solo para implementar. **Nunca** se cita en la UI.

---

## 1. Propósito y precedencia

Este contrato fija:

1. El acuerdo de trabajo sobre el repositorio.
2. La estructura de módulos, rutas y menú.
3. El contrato de autenticación y sesión.
4. El control de rol en UI (`RolAccesoService`) y la regla de textos.
5. El contrato visual: paleta, componentes CSS, SweetAlert, modales, tooltips, animaciones.
6. El contrato de listas (DataGrid) y formularios.
7. El contrato de servicios HTTP y el catálogo de endpoints con payloads.
8. Las divergencias conocidas y el checklist.

**Precedencia:** si una documentación antigua y el código de `shared/services` no coinciden, **manda el código del servicio**. Si cambia un servicio, se actualiza este contrato en el mismo cambio, y `como-funciona.md` siempre (§2).

---

## 2. Acuerdo de trabajo (obligatorio)

1. **Solo se hace lo que se pide.** Nada de mejoras, refactors ni correcciones "de paso".
2. **Comandos de terminal:** se permiten los necesarios para la tarea (servidor local, compilación, consultas de git). Se pregunta antes de instalar paquetes, borrar o publicar.
3. Tocar solo los archivos necesarios para la tarea.
4. Los hallazgos de `contexto.md` §16 son estado conocido: **no se corrigen** sin petición explícita.
5. Commits, push y PRs solo si el usuario los pide.
6. No modificar demos de Minible ni código legado de transporte salvo petición.
7. **Tres documentos, una sola entrega.** Todo cambio actualiza en el mismo momento:
   - `como-funciona.md`: la sección del módulo y un renglón en su **Registro de cambios**. Siempre.
   - `contexto.md`: si cambian campos, columnas, archivos, rutas o hallazgos.
   - `contrato.md`: si cambian reglas, roles, endpoints o payloads.
8. **Las pruebas no guardan nada:** el front local apunta a la **API de producción**. No se crea, edita, activa ni opera dinero al probar.
9. Los cambios visuales se revisan en el navegador local antes de entregarse.

---

## 3. Stack y límites

| Usar en negocio | No usar como patrón nuevo |
|---|---|
| Angular 17 + Reactive Forms | FakeBackend / `JwtInterceptor` |
| DevExtreme `dx-data-grid`, `dx-select-box`, `dx-date-box`, `dx-chart` | Otra librería de grid o charts (Apex/Chart.js/ECharts son de demos) |
| SweetAlert2 con `background: '#0d121d'` | `alert()` / `confirm()` nativos |
| `NgbModal` con `ng-template` en la lista | Modales custom (excepciones: `app-form-preview` y visor de documentos) |
| `RolAccesoService` para acciones sensibles | Tooltips/HTML con "según API/Swagger", "requiere rol X" |
| Servicios `providedIn: 'root'` en `shared/services` | HTTP directo en componentes |
| Clases globales de `src/styles.scss` | Estilos que reinventan banner, campos o botones |
| Google Maps JS nativo (script de `main.ts`) | Cargar otra instancia del script de Maps |

---

## 4. Módulos, rutas y menú

### 4.1 Estructura de un feature

```
src/app/pages/<dominio>/
  <dominio>.module.ts
  <dominio>-routing.module.ts
  lista-<dominio>/lista-<dominio>.component.ts|html|scss
  agregar-<dominio>/agregar-<dominio>.component.ts|html|scss   # alta y edición
```

Pantallas de operación opcionales al mismo nivel (`abrir-boveda`, `abrir-turno`, `distribucion-sala`). Todo `styleUrl` declarado debe existir.

### 4.2 Module del feature

Declarar sus componentes e importar según necesidad: `CommonModule`, `FormsModule`, `ReactiveFormsModule`, `DxDataGridModule`, `DxSelectBoxModule`, `DxDateBoxModule`, `DxChartModule`, `NgbModalModule`/`NgbTooltipModule`/`NgbModule` y el `<dominio>-routing.module`. `SharedModule` **no exporta** `UIModule`; si se necesita `app-page-title` o `app-loader`, importar `UIModule`.

### 4.3 Routing del feature

```ts
{ path: '', component: ListaXComponent },
{ path: 'agregar-x', component: AgregarXComponent },
{ path: 'editar-x/:idX', component: AgregarXComponent },
```

### 4.4 Registro

1. Lazy en `pages/pages-routing.module.ts`: `{ path: '<dominio>', loadChildren: () => import('./<dominio>/<dominio>.module').then(m => m.XModule) }`.
2. Item en `layouts/sidebar/menu.ts` (`id` único, `label`, `icon` `uil-*`, `link`), dentro de su sección `isTitle`.
3. Servicio en `shared/services/<dominio>.service.ts`.

### 4.5 Rutas raíz (no modificar sin petición)

| Path | Destino |
|---|---|
| `account` | AccountModule |
| `login` | LoginComponent + `NoAuthGuard` |
| `''` | LayoutComponent + PagesModule + `AuthGuard` |
| `pages` | ExtrapagesModule + `AuthGuard` |

### 4.6 Mapa menú → path → carpeta

| Menú | Path | Carpeta |
|---|---|---|
| Tablero | `/dashboard` | `pages/dashboards/default` |
| Módulos · Permisos · Roles · Clientes · Bitácora · Usuarios | `/modulos` · `/permisos` · `/roles` · `/clientes` · `/bitacora` · `/usuarios` | `pages/<mismo nombre>` |
| Salas · Zonas · Máquinas · Cajas · Afiliados · Monederos | `/salas` · `/zonas` · `/maquinas` · `/cajas` · `/afiliados` · `/monederos` | `pages/<mismo nombre>` |
| Bóveda | `/tesoreria` | `pages/tesoreria` |
| Ap. Turnos | `/turnos` | `pages/turnos` |
| Tablero de Sala | `/tablero-sala` | `pages/operacion-sala` |
| Transacciones | `/transacciones` | `pages/transacciones` |
| POS | `/recarga` | `pages/recarga` |
| Promociones · Monitoreo | `/promociones` · `/monitoreo` | `pages/promociones` · `pages/monitoreo` |
| Lealtad | `/lealtad` | **sin módulo** |
| Perfil | `/contacts/profile` | `pages/contacts/profile` |
| Cajero (comentado en menú) | `/cajero` | `pages/cajero` |

---

## 5. Autenticación y sesión

1. Login: `POST /login { userName, password }`. La respuesta puede ser la sesión o un desafío (`segundoFactor: 'requerido'`, `tokenDesafio`), que se completa con `POST /login/segundo-factor { tokenDesafio, codigo }`.
2. Banderas de la sesión: `debeCambiarPassword` → `/account/cambiar-contrasena`; `debeConfigurarSegundoFactor` → `/account/segundo-factor`. Se redirige **sin alerta previa**.
3. Se guarda en **`sessionStorage`**: `token`, `user` y `permissions`. Contraseñas, PIN y códigos **nunca** se guardan; la contraseña temporal solo viaja en memoria.
4. Los errores llegan como `ApiError { status, message, error, codigo, raw }`. Se muestran con `mensajeError(error, porDefecto)` y se distinguen por `codigo`, no por el texto.
5. 401 → cierra sesión y recarga, salvo en login, segundo factor y ajuste de monedero, donde se muestra el mensaje.
6. `AuthGuard` solo verifica token; no hay guard por rol ni permiso.
7. Usuario actual: `RolAccesoService` (`obtenerRolUsuarioLogueado`, `obtenerIdSalaSesion`, `esUsuarioDeSala`).
8. Para omitir el Bearer: `new HttpContext().set(SKIP_APP_AUTH, true)`.
9. No reactivar `JwtInterceptor`, fake-backend ni la carga de `ngx-permissions` sin petición.

---

## 6. Control de rol en UI

Archivo: `shared/services/rol-acceso.service.ts`. Regla: `.cursor/rules/aura-ui-permisos.mdc`.

### 6.1 Catálogo de roles (ids string)

| Id | Etiqueta |
|---|---|
| 1 | SA |
| 2 | Dev |
| 3 | Cliente |
| 4 | Administrador |
| 5 | Gerente |
| 6 | Jefe de Sala |
| 7 | Cajero |
| 8 | Técnico |

### 6.2 Acciones (`AccionConControlRol`)

| Acción | Roles permitidos | Pantalla donde se valida |
|---|---|---|
| `gestionarCajasCliente` | 3 | agregar-caja |
| `registrarAfiliado` | 5, 6, 7 | agregar-afiliado |
| `actualizarNivelVipAfiliado` | 5 | lista-afiliados |
| `verCumpleanerosAfiliados` | 1, 2, 3, 4 | lista-afiliados |
| `bloquearAfiliado` | 5, 6 | lista-afiliados (bloquear y desbloquear) |
| `registrarAutoexclusionAfiliado` | 5, 6, 7 | lista-afiliados |
| `cancelarAutoexclusionAfiliado` | 5, 6 | lista-afiliados |
| `abrirTesoreriaDelDia` | 5, 6 | lista-tesoreria, abrir-boveda |
| `cerrarTesoreriaDelDia` | 5, 6 | lista-tesoreria (cerrar, reponer, retirar) |
| `retirarTesoreria` | 5 | **sin aplicar** |
| `reponerEfectivoTurno`, `retirarEfectivoTurno`, `suspenderTurno`, `reactivarTurno` | 5, 6 | lista-turnos |
| `corteParcialTurno` | 7 | lista-turnos |
| `abrirTurno`, `cerrarTurnoPropio` | 7 | POS (modales sin botón) |
| `cerrarTurnoForzado` | 5 | lista-tesoreria, lista-turnos, POS |
| `registrarPromocion` | 1, 2, 4, 5 | agregar-promocion |
| `otorgarBonoVentanilla` | 5, 6, 7 | **sin aplicar** |
| `gestionarBonosAvanzado` | 5 | **sin aplicar** |
| `cargarMonedero` | 7 | **sin aplicar** (POS) |
| `descargarEfectivoMonedero` | 7 | lista-monederos, POS |
| `traspasoMonedero`, `reemplazarMonedero` | 7 | lista-monederos |
| `gestionarMonedero` | 5, 6, 7 | **sin aplicar** |
| `cambiarEstatusMonedero` | 5, 6 | lista-monederos |
| `ajustarSaldoMonedero` | 5 | lista-monederos |
| `vincularTelefonoMonedero` | 7 | lista-monederos |
| `revocarTelefonoMonedero` | 5 | lista-monederos |
| `canjearPuntos` | 7 | **sin aplicar** (no hay pantalla) |
| `gestionarUsuarios` | 1, 3, 4, 5 | reiniciar contraseña y segundo factor |
| `verBitacora` | 1, 2, 3, 4, 5 | **sin aplicar** |
| `exigirPinSala` | 5 | lista-salas |
| `enrolarRb` | 5, 8 | lista-maquinas |
| `verDashboardSala` | 1 a 6 | operacion-sala |
| `cierreManualSesion` | 5 | operacion-sala |

Guardar salas se reserva al perfil Cliente con `esPerfilClienteLogueado()`.

### 6.3 Flujo obligatorio en acciones sensibles

Validar **antes** de abrir el modal y **otra vez** antes de llamar a la API:

```ts
if (!this.rolAcceso.validar('miAccion')) return; // muestra la alerta si no puede
```

Para mostrar u ocultar un botón sin alerta: `this.rolAcceso.puede('miAccion')`. La forma larga `puedeRealizarAccion(accion, rol)` + `mostrarAccesoDenegado(accion)` sigue siendo válida.

### 6.4 Helpers

| Método | Uso |
|---|---|
| `validar(accion)` | Devuelve si puede; si no, muestra la alerta |
| `puede(accion)` | Solo devuelve si puede |
| `obtenerEtiquetaRol(idRol)` | Etiqueta de rol |
| `obtenerRolUsuarioLogueado()` | `String(user.rol)` o `null` |
| `obtenerIdSalaSesion()` | Sala del usuario o `null` |
| `esUsuarioDeSala()` | `true` para 5 a 8 |
| `obtenerIdClientePorDefectoFormulario()` | `user.idCliente` salvo SA/Dev |
| `esPerfilClienteLogueado()` | `rol === '3'` |
| `mostrarAccesoSoloPerfilCliente('cajas' \| 'sucursales' \| 'afiliados')` | Alerta de acciones del perfil Cliente |
| `mostrarAccesoDenegado(accion)` | Alerta estándar |

### 6.5 Textos prohibidos en UI (HTML, tooltips, SweetAlert)

- "según API", "según Swagger", "según el servidor", "documentación", "La API devolverá…".
- "Requiere rol X", "solo Gerente", ids de rol o de catálogo, rutas de endpoints (`/cajas/list`).
- "Tesorería": en pantalla siempre **Bóveda**.
- El tooltip describe la función; el acceso lo resuelve `RolAccesoService`, cuya alerta es la única que nombra roles.

### 6.6 Extender el catálogo de acciones

1. Añadir la clave a `AccionConControlRol`.
2. Registrarla en `ACCIONES` con `rolesPermitidosIds`, `titulo`, `subtitulo` y `tituloRolesPermitidos` (texto para el usuario).
3. Invocar el flujo §6.3 en el componente.
4. Añadir la fila en §6.2 de este contrato.

### 6.7 Permisos de catálogo

`sessionStorage.permissions`, `Permiso` (enum), `HasPermissionDirective` y `ngx-permissions` existen pero **no forman parte del contrato activo**. No asumir que filtran nada.

---

## 7. Contrato visual

### 7.1 Tokens de color

| Token | Valor |
|---|---|
| Fondo base (layout, banners, modales, Swal) | `#0d121d` |
| Acento primario | `#e40041` |
| Acento rosa | `#ff1a5b` |
| Azul secundario / foco | `#6a8cff` |
| Botón éxito formulario | `#1f7a4d` (hover `#239b63`) |
| Confirmar / cancelar Swal | `#3085d6` / `#d33` |
| Estatus activo | `#0f2e22` · `#1f5c45` · `#34d399` |
| Estatus inactivo | `#2a0a14` · `#7a1330` · `#ff1a5b` |
| Montos en modales | efectivo `#34c38f`, promocional `#50a5f1`, puntos `#f1b44c`, total `#5b73e8`, alerta `#f46a6a` |
| Primary Bootstrap (Minible) | `#5b73e8` |

Tema fijo **dark**. Fuente base IBM Plex Sans; los componentes AuraNet declaran Poppins.

### 7.2 Estructura de pantalla

```html
<div class="container-fluid" [@fadeInRight]>
  <div class="title-banner-card shadow-sm">
    <div class="title-banner-content">
      <div class="d-flex align-items-center">
        <div class="title-icon"><i class="fas fa-..."></i></div>
        <div>
          <h4 class="title-title">Título</h4>
          <p class="title-subtitle">Subtítulo</p>
        </div>
      </div>
      <div class="title-actions">
        <div class="title-tagline"><span class="line"></span>Control y configuración centralizada</div>
        <div class="title-buttons"><!-- botones de cabecera --></div>
      </div>
    </div>
  </div>
  <!-- contenido -->
</div>
```

`fadeInRight` se importa de `core/fade-in-right.animation.ts` y se declara en `animations` del componente.

### 7.3 Botones

| Contexto | Clase | Icono / texto |
|---|---|---|
| Nuevo | `btn-title btn-title--primary` | `fas fa-plus` "Nuevo" |
| Contraer Grid | `btn-title btn-title--ghost` | `fas fa-expand` |
| Restablecer | `btn-title btn-title--danger` | `fas fa-sync-alt` |
| Guardar formulario | `btn-alt btn-alt--success` | `fas fa-check` "Guardar" / "Actualizar" |
| Cancelar formulario | `btn-alt btn-alt--cancel` | `fas fa-times` "Cancelar" |
| Acción de fila | `btn btn-sm btnAcciones` + id (§7.4) | icono FA + `ngbTooltip` |
| Tarjeta de operación | `btn-action-large btn-<modulo>-<accion>` con `.btn-action-icon` + `.btn-action-label` + `.btn-action-desc` | |

### 7.4 Ids de acción de fila (colores definidos en `styles.scss`)

`#actualizarButton` (editar, `fa fa-edit`), `#pinButton` (activar, `fa fa-arrow-up`), `#deleteButton` (desactivar, `fa fa-arrow-down`), `#mapButton`, `#resumenButton`, `#historialButton`, `#bovedaAbiertaSalaButton`, `#eliminarTesoreriaButton`, `#cambiarEstatusButton`, `#reemplazarMonederoButton`, `#historialMonederoButton`, `#reponerButton`, `#retirarButton`, `#suspenderTurnoButton`, `#corteParcialButton`, y clases `--monederos-consultar-saldo-grid`, `--turno-detalle`, `--turno-resumen`, `--turno-movimientos`. Una acción nueva reutiliza un id existente o define su color en `styles.scss` siguiendo el mismo patrón (fondo oscuro, borde, icono de color).

### 7.5 Campos

**Texto / número:**

```html
<label class="field">
  <span class="field-label text-white">Etiqueta <span style="color:#e40041">*</span></span>
  <div class="input-sleek">
    <i class="fas fa-..."></i>
    <input class="sleek-control" formControlName="campo" placeholder="..." autocomplete="off" />
    <span class="sleek-line"></span>
  </div>
</label>
```

**Select:** `dx-select-box` con `class="dx-select-box-custom dx-select-box-<icono>"`, `displayExpr`, `valueExpr="id"`, `[searchEnabled]="true"`, `[showClearButton]="true"`, placeholder "Selecciona …", `noDataText`.

**Fecha:** `dx-date-box type="date"` con `displayFormat` y `dateSerializationFormat` `yyyy-MM-dd` y `[inputAttr]="dateBoxAttr('campo')"`.

**Monto (nuevo):** `<input formControlName="monto" type="text" appMonto>`; porcentaje con `appMonto="porcentaje"`. Importar `MontoInputDirective` en el módulo. Validador `dosDecimales`. La utilidad `aplicarMontoInputEnCampo` solo se mantiene donde ya existe.

**PIN:** `<app-pin-cajas formControlName="pin">`, 4 a 6 dígitos. Se limpia después de cada intento.

**Secciones de formulario:** `.form-section` > `.section-header` (`.section-icon` + `h5.section-title` + `.section-line`).

### 7.6 Estatus

- Estatus genérico (0/1): `<span class="estatus" [ngClass]="estatus === 1 ? 'estatus-activo' : 'estatus-inactivo'">Activo|Inactivo</span>`.
- Estatus de dominio (caja, afiliado, monedero, turno, bóveda): pill con color por código de catálogo o color del backend (ver `contexto.md` §11).

### 7.7 SweetAlert2 (presets)

| Uso | Configuración |
|---|---|
| Confirmación | `warning`, `showCancelButton`, `#3085d6` / `#d33`, "Confirmar" / "Cancelar", `background: '#0d121d'` |
| Éxito | "¡Operación Exitosa!", `success`, con `alertaTrasCargando` |
| Error | "¡Ops!" o "¡Error!", `error`, texto de `mensajeError(error, porDefecto)`; nunca `[object Object]` |
| Campos faltantes | `FormularioValidacionSwalService.resaltarYAlertarSiInvalido(form, etiquetas)`; renglones `.sw-falta[data-campo]` que llevan al campo |
| Acceso denegado | exclusivamente `RolAccesoService` |
| Grupo no agrupado | "¡Ops!" "Debes arrastrar un encabezado de una columna para expandir o contraer grupos." |

Sin alertas antes de redirigir por contraseña temporal o segundo factor.

### 7.8 Modales `NgbModal`

- Plantilla `<ng-template #modalX let-modal>` en el HTML de la lista; `@ViewChild('modalX')`.
- Apertura: `this.modalService.open(this.modalX, { size: 'md'|'lg'|'xl', windowClass: 'modal-holder modal-<accion>', centered: true, backdrop: 'static', keyboard: true })`; referencia en `modalRef`; cerrar con `cerrarModal()`.
- Estructura: `.modal-header.modal-accion-header.modal-accion-header--<accion>` (barra de color, §7.9) → `.modal-body` con campos §7.5 y `.form-indication` → `.modal-footer.modal-accion-footer` con `btn-alt--cancel` y botón de acción deshabilitado si `form.invalid || guardando`.

### 7.9 Colores de modales y botones de operación

Barras de encabezado: close `#f46a6a`, reponer/cargar `#34c38f`, retirar/descargar `#f1b44c`, estatus/consultar `#50a5f1`, abrir-turno `#34c38f`, cerrar-turno `#f1b44c`, reponer-turno `#20c997`, retirar-turno `#6f42c1`, suspender `#6c757d`, resumen-turno `#17a2b8`, movimientos-turno `#fd7e14`.

Tarjetas de operación: abrir `#00acc1`, cerrar `#ff6d00`, descargar `#7c4dff`, consultar `#2979ff`, reponer `#00c853`, retirar `#ff9800`, suspender `#c62828`, reactivar `#009688`, corte `#673ab7`; bóveda: abrir `#0d9488`, cerrar `#e11d48`, reponer `#2563eb`, retirar `#d97706`.

### 7.10 Pestañas de operación ("Centro de Operaciones")

`nav` con botones `.promo-tab-btn` (icono + caption), panel `.promo-tab-panel` con `[@promoTabPanel]="tabActual"` (o `turnoTabPanel` en turnos) y `[ngSwitch]` por pestaña; cada pestaña contiene tarjetas `btn-action-large` en `row g-3` (`col-12 col-md-6 col-xl-4`).

### 7.11 Tooltips

`ngbTooltip` con la configuración global (`aura-tooltip`, `placement top`, `strategy fixed`, sin animación). Texto funcional corto ("Editar", "Activar", "Ver resumen"), sin roles ni endpoints.

### 7.12 Animaciones disponibles

| Trigger | Archivo | Uso previsto |
|---|---|---|
| `fadeInRight` | `core/fade-in-right.animation.ts` | Entrada de toda pantalla |
| `slideDownFade` | `core/slide-down-fade.animation.ts` | Paneles que aparecen/desaparecen |
| `previewModal` | `core/modal-animation.ts` | Overlay de previsualización |
| `promoTabPanel` / `turnoTabPanel` | definidos en cada componente (260ms `cubic-bezier(0.33,1,0.68,1)`) | Cambio de pestaña |

### 7.13 Estilos por componente

- SCSS del componente con `:host`; no usar `::ng-deep` sin `:host`.
- Budgets: 85 KB aviso / 90 KB error por hoja de componente.
- Breakpoints en uso: 1400, 1200, 1100, 992, 900, 768, 640, 576, 480, 400 px.

### 7.14 Escritura en pantalla

- **Title Case** en títulos, etiquetas, columnas, tarjetas y alertas; conectores en minúscula (de, la, y, o) y siglas intactas.
- Se escribe así en el código. **Nunca** `text-transform: uppercase`.
- Todo en español.

---

## 8. Contrato de listas (`dx-data-grid`)

### 8.1 Servicio

`obtenerXData(page: number, limit: number)` → `GET /<recurso>/{page}/{limit}`. La respuesta paginada es:

```json
{ "data": [ ... ], "paginated": { "total": 0, "page": 1, "lastPage": 1 } }
```

### 8.2 Store

```ts
new CustomStore({
  key: 'id',
  load: async (loadOptions: any) => {
    const take = Number(loadOptions?.take) || this.pageSize;   // 20
    const skip = Number(loadOptions?.skip) || 0;
    const page = Math.floor(skip / take) + 1;
    const resp: any = await lastValueFrom(this.servicio.obtenerXData(page, take).pipe(take(1)));
    // data = resp.data; total = resp.paginated.total
    return { data, totalCount: total };
  }
});
```

### 8.3 Configuración del grid

`[remoteOperations]="{ paging: true, filtering: true }"`, `keyExpr="id"`, `showBorders`, **`[showColumnLines]="false"`**, `[showRowLines]="true"`, `rowAlternationEnabled`, `columnHidingEnabled`, 20 por página, `infoText="Página {0} de {1}"`, buscador, panel de agrupación, `filter-row` **sin cuadro** y sin exportación.

- **Buscador y filtros trabajan sobre la página cargada** con `aplicarFiltroLocal(filas, loadOptions)`. No se envían a la API.
- Vacíos con `(onCellPrepared)="celdaVacia($event)"` → `--`.

### 8.4 Columnas

- Primera columna **Acciones** (`cellTemplate`, `allowFiltering/Sorting/Grouping false`), botones §7.4 con `ngbTooltip` y spinner mientras procesa.
- Columnas de datos con `dataField` siempre (sin `dataField` no filtran ni agrupan).
- Última columna **Estatus** (§7.6).
- Fechas con `dataType` y formato `dd/MM/yyyy` (o `dd/MM/yyyy HH:mm`); montos con `format: { type: 'currency', currency: 'MXN' }` o pipe `currency`.

### 8.5 Cabecera y acciones estándar

- Tarjetas `app-stat-card`: Registrados, Activos en Página, Página.
- `agregar()` → `/<dominio>/agregar-x`; `actualizarX(id)` → `/<dominio>/editar-x/{id}`.
- `toggleExpandGroups()` (alerta si no hay agrupación); `limpiarCampos()` limpia agrupación y filtros y recarga.
- Activar/Desactivar: confirmación → `CargandoGlobal.mostrar()` → `updateEstatus(id, 1|0)` → `alertaTrasCargando` → recarga.

---

## 9. Contrato de formularios

1. `FormBuilder` + `Validators`; validadores de grupo para relaciones.
2. Misma pantalla para alta y edición, leyendo `:idX`.
3. Catálogos en `ngOnInit`; cascadas cliente → sala → zona, limpiando hijos al cambiar el padre.
4. `idCliente` por defecto con `obtenerIdClientePorDefectoFormulario()`.
5. Submit inválido: `markAllAsTouched()` + alerta de campos faltantes (§7.7) y **`return`**.
6. Validación de rol (§6.3) antes de la vista previa o el envío.
7. **Vista previa** (`app-form-preview`) solo en Clientes, Usuarios, Zonas, Salas, Cajas, Afiliados y Monederos. No en Módulos, Roles, Permisos ni Máquinas. Un módulo nuevo la lleva solo si el usuario lo pide.
8. **Guardar:** `CargandoGlobal.mostrar()` → petición →
   - éxito: navegar al listado y `alertaTrasCargando("¡Operación Exitosa!")`;
   - error: `alertaTrasCargando` con `mensajeError` y **permanecer en el formulario**.
9. Verbo de edición: el que ya use el servicio del dominio (§11).
10. Montos: `min(0.01)` en movimientos de dinero, `min(0)` en efectivo contado de turnos, siempre `dosDecimales`.
11. PIN, contraseñas y códigos se borran del formulario después de cada intento.
12. Archivos: `UsuariosService.uploadFile(file, folder, idModule)` → `POST /s3/upload`:

| Dominio | folder | idModule |
|---|---|---|
| Clientes | `clientes` | `1` |
| Usuarios | `usuarios` | `2` |
| Salas | `salas` | `6` |
| Afiliados | `afiliados` | `6` |
| Máquinas | `maquinas` | `8` |

---

## 10. Contrato de servicios HTTP

### 10.1 Forma

```ts
@Injectable({ providedIn: 'root' })
export class XService {
  constructor(private http: HttpClient) {}
  obtenerXData(page: number, limit: number): Observable<any> {
    return this.http.get(`${environment.API_SECURITY}/x/${page}/${limit}`);
  }
}
```

### 10.2 Convenciones de paths

| Operación | Patrón |
|---|---|
| Listado completo | `GET /recurso/list` |
| Paginado | `GET /recurso/{page}/{limit}` (excepciones: `/promociones/paginado/…`, `/pos/turnos/paginado/…`) |
| Detalle | `GET /recurso/{id}` |
| Alta | `POST /recurso` |
| Edición | `PATCH /recurso/{id}` (excepciones `PUT`: módulos, permisos, roles, clientes, promociones) |
| Estatus 0/1 | `PATCH /recurso/estatus/{id}` (roles, usuarios, clientes, salas, zonas, máquinas, cajas, afiliados) o `PATCH /recurso/{id}/estatus` (módulos, permisos, monederos, tesorerías), body `{ estatus }`, respuesta texto |
| Baja | `DELETE /recurso/{id}` |
| Catálogos | `GET /cat<nombre>/list` |
| Operación | `POST /recurso/<verbo>` |

### 10.3 Usuarios de sala

Para los roles 5 a 8 la API toma `idCliente` e `idSala` del token. `SesionSalaInterceptor` los quita del cuerpo cuando coinciden con la sesión: no hay que hacerlo en cada pantalla.

### 10.4 Idempotencia

`IdempotencyInterceptor` agrega `Idempotency-Key` a estos POST. Una operación de dinero nueva **debe agregarse a su lista**:

- `/pos/monederos/cargar | descargar | promocion | puntos`
- `/pos/turnos/abrir | cerrar | cerrar-forzado | reponer | retirar`
- `/monederos/traspaso | ajuste | reemplazar`
- `/tesorerias/abrir | cerrar | reponer | retirar | retirar-ganancia`
- `/promociones/otorgar | otorgar-masivo | cancelar/{id} | convertir/{id}`
- `/lealtad/puntos/canjear`
- `/sesiones-juego/{id}/cierre-manual`

---

## 11. Catálogo de endpoints consumidos

Paths relativos a `{API_SECURITY}`.

### 11.1 Auth y cuenta

| Método | Endpoint | Body / notas |
|---|---|---|
| POST | `/login` | `{ userName, password }` → sesión o `{ segundoFactor, tokenDesafio }` |
| POST | `/login/segundo-factor` | `{ tokenDesafio, codigo }` |
| GET | `/segundo-factor` | `{ activo, obligatorio, debeConfigurar, codigosRespaldoRestantes, desde }` |
| POST | `/segundo-factor/alta` | `{}` |
| POST | `/segundo-factor/activar` · `/segundo-factor/codigos-respaldo` | `{ codigo }` |
| POST | `/segundo-factor/desactivar` | `{ password, codigo }` |
| POST | `/login/usuario/recuperar/acceso` | correo → texto |
| POST | `/login/cambiar/accesso` | en sesión `{ userName, password, passwordActual }`; con token de recuperación `{ userName, password }` y su Bearer |
| POST | `/login/recuperar/confirmacion` | `{ userName }` (pasos sin mostrar en el login) |
| PATCH | `/login/verify` | `{ userName, codigo }` → texto |
| POST | `/login/pasajero/registro` | legado transporte |

### 11.2 Administración

| Dominio | Endpoints |
|---|---|
| Módulos | GET `/modulos/{page}/{size}`, `/modulos/list`, `/modulos/{id}` · POST `/modulos` `{nombre, descripcion}` · PUT `/modulos/{id}` · PATCH `/modulos/{id}/estatus` · DELETE `/modulos/{id}` |
| Permisos | GET `/permisos/{page}/{size}`, `/permisos/permisosAgrupados`, `/permisos/{id}` · POST `/permisos` `{idModulo, nombre, descripcion}` · PUT `/permisos/{id}` · PATCH `/permisos/{id}/estatus` · DELETE `/permisos/{id}` |
| Roles | GET `/roles/{page}/{size}`, `/roles/list`, `/roles/{id}` · POST `/roles` `{nombre, descripcion}` · PUT `/roles/{id}` · PATCH `/roles/estatus/{id}` · DELETE `/roles/{id}` |
| Usuarios | GET `/usuarios/list`, `/usuarios/{page}/{size}`, `/usuarios/{id}`, `/usuarios/list/cliente/{idCliente}/rol` · POST `/usuarios` `{userName, passwordHash, nombre, apellidoPaterno, apellidoMaterno, telefono, fotoPerfil, idRol, idCliente, idSala, permisosIds[]}` · PATCH `/usuarios/{id}` (sin userName) · PATCH `/usuarios/estatus/{id}` · PATCH `/usuarios/actualizar/contrasena/{id}` `{passwordActual, passwordNueva, passwordNuevaConfirmacion}` · POST `/usuarios/{id}/reiniciar-contrasena` `{}` · POST `/usuarios/{id}/segundo-factor/reiniciar` `{}` · DELETE `/usuarios/{id}` |
| S3 | POST `/s3/upload` FormData `file`, `folder`, `idModule` → `{ url }` |
| Bitácora | GET `/bitacora/{page}/{size}`, `/bitacora/{id}` |
| Clientes | GET `/clientes/list`, `/clientes/{page}/{size}`, `/clientes/{id}` · POST `/clientes` · PUT `/clientes/{id}` (sin `rfc` si no cambió) · PATCH `/clientes/estatus/{id}` · DELETE `/clientes/{id}` |

Payload de cliente: `{ idPadre, rfc, tipoPersona (1 física | 2 moral), estatus (1), nombre, apellidoPaterno, apellidoMaterno, telefono, correo, estado, municipio, colonia, calle, entreCalles, numeroExterior, numeroInterior, cp, nombreEncargado, telefonoEncargado, correoEncargado, sitioWeb, logotipo, constanciaSituacionFiscal, comprobanteDomicilio, actaConstitutiva }`.

### 11.3 Dashboard

`POST /dashboard/kpis`

```ts
interface DashboardKpisRequest { fechaInicio: string; fechaFin: string; filtro: number /* 0 manual, 1 hoy, 2 semana, 3 mes */; idCliente: number; }
interface DashboardKpisResponse {
  periodo?: { fechaInicio?; fechaFin?; filtroAplicado?; granularidad? };
  alcance?: { clienteBase?: number; clientesIncluidos?: number[] };
  kpis?: { ggr?; ngr?; totalApuestas?; totalGanancias?; totalBonos?; bonusToGgrPorcentaje?; jugadoresActivos?;
           nuevosAfiliados?; totalSesiones?; duracionPromedioSesionMin?; arpu?; dauPromedio?; dauMaximo?;
           totalDepositos?; totalRetiros?; netCashFlow? };
  tendencias?: { ingresos?: Record<string, unknown>[] };      // periodo / valor
  ranking?: { top5MaquinasPorApuestas?: Record<string, unknown>[] };
  promociones?: { porEstatus?: Record<string, unknown>[] };
}
```

### 11.4 Estructura

| Dominio | Endpoints |
|---|---|
| Salas | GET `/salas/list`, `/salas/{page}/{size}`, `/salas/{id}`, `/salas/by-cliente/{idCliente}` · POST `/salas` · PATCH `/salas/{id}` · PATCH `/salas/estatus/{id}` · DELETE `/salas/{id}` · GET `/catmonedas/list`, `/catestatuslicencia/list` |
| Layout de sala | GET `/layout/mapa/{idSala}` · PATCH `/layout/mapa/{idSala}` `{ areaPoligonoJson }` |
| Zonas | GET `/zonas/list`, `/zonas/{page}/{size}`, `/zonas/by-sala/{idSala}`, `/zonas/{id}` · POST `/zonas` · PATCH `/zonas/{id}` · PATCH `/zonas/estatus/{id}` · DELETE `/zonas/{id}` · GET `/cattiposzona/list` |
| Máquinas | GET `/maquinas/list`, `/maquinas/{page}/{size}`, `/maquinas/by-sala/{idSala}`, `/maquinas/{id}` · POST `/maquinas` · PATCH `/maquinas/{id}` · PATCH `/maquinas/estatus/{id}` · DELETE `/maquinas/{id}` · GET `/cattiposmaquina/list`, `/catfabricantes/list`, `/catestatusmaquina/list` |
| Cajas | GET `/cajas/list`, `/cajas/{page}/{size}`, `/cajas/{id}` · POST `/cajas` · PATCH `/cajas/{id}` · PATCH `/cajas/estatus/{id}` · DELETE `/cajas/{id}` · GET `/cattiposcaja/list`, `/catestatuscaja/list` |

Payloads:

- Sala (`buildPayloadSala`): `{ nombre, nombreComercial, descripcion, logotipo, direccion, pais ('MEX'), estado, municipio, colonia, calle, numeroExterior, numeroInterior, codigoPostal, referencias, latitud, longitud (8 decimales), metrosCuadrados, numeroNiveles, capacidadPersonas, planoArquitectonico, planoDistribucion, licenciaOperacion, fechaVencimientoLicencia, idMonedaPrincipal, fechaInicioContrato, fechaFinContrato, idEstatusLicencia, idCliente, … }` (vacíos → `''` en textos y `null` en números/fechas).
- Zona: `{ nombre, descripcion, idTipoZona, idSala, nivel, anchoMetros, altoMetros, areaMetrosCuadrados, capacidadMaximaPersonas, capacidadMaximaMaquinas, areaPoligonoJSON }` (sin `idCliente`).
- Caja: `{ idSala, idZona, codigo, nombre, descripcion, idTipoCaja, idEstatusCaja: 2, limiteEfectivo, requiereArqueo }`.
- Layout:

```ts
interface AreaPoligonoJsonPayload {
  dimensiones: { ancho: number; alto: number; zoom: number };
  maquinaTamano: { ancho: number; alto: number };
  zonas: Array<{ id: number; x: number; y: number; w: number; h: number; maquinas: unknown[] /* {id,x,y} */ }>;
  maquinasSinZona: unknown[];
  entrada?: { x: number; y: number; r: number } | null;
  salida?: { x: number; y: number; r: number } | null;
}
```

### 11.5 Afiliados

| Método | Endpoint | Body / query |
|---|---|---|
| GET | `/afiliados/list`, `/afiliados/{page}/{limit}`, `/afiliados/{id}` | |
| GET | `/afiliados/buscar` | query libre (`texto`, `idSala`, fechas…) |
| GET | `/afiliados/numero/{numeroIdentificacion}` | |
| GET | `/afiliados/{id}/resumen`, `/afiliados/{id}/monederos` | |
| GET | `/afiliados/cumpleaneros` | `?tipo=hoy\|mes` |
| GET | `/afiliados/inactivos/sin-actividad` | |
| GET | `/afiliados/list/sin-monedero` | (monederos) |
| POST | `/afiliados` | payload de alta |
| PATCH | `/afiliados/{id}`, `/afiliados/estatus/{id}` | |
| DELETE | `/afiliados/{id}` | baja lógica |
| POST | `/afiliados/{id}/bloquear` | `{ motivo, fechaFinBloqueo: 'YYYY-MM-DD' }` |
| POST | `/afiliados/{id}/desbloquear` | `{}` |
| POST | `/afiliados/{id}/autoexclusion` | `{ motivo, duracionDias (≥30), observaciones }` |
| DELETE | `/afiliados/{id}/autoexclusion` | |
| POST | `/afiliados/{id}/nivel-vip` | `{ idNivelVIP, motivo }` |
| GET | `/cattiposidentificacion/list`, `/catnivelesvip/list`, `/catestatusafiliado/list` | |

Los servicios validan que `id` sea entero ≥ 1 antes de construir la URL.

### 11.6 Monederos y POS de monederos

| Método | Endpoint | Body / query |
|---|---|---|
| GET | `/monederos/{page}/{size}` | `?todos=true` opcional |
| GET | `/monederos/list`, `/monederos/{id}`, `/monederos/numero/{numero}`, `/monederos/afiliado/{idAfiliado}`, `/monederos/movimientos/historial/{id}`, `/monederos/motivos-ajuste` | |
| POST | `/monederos` | `{ idAfiliado, numeroMonedero, idEstatusMonedero, esPrincipal, codigoRFID?, alias, pin? }` |
| PATCH | `/monederos/{id}` | solo `{ numeroMonedero, esPrincipal, codigoRFID?, alias, pin? }` |
| PATCH / DELETE | `/monederos/{id}/estatus` · `/monederos/{id}` | |
| POST | `/monederos/cambiar-estatus` | `{ idMonedero, idEstatusMonedero (1, 3, 4, 6), motivo }` |
| POST | `/monederos/traspaso` | `{ idMonederoOrigen, idMonederoDestino, monto, idTurnoCaja?, pin? }` |
| POST | `/monederos/ajuste` | `{ idMonedero, tipoAjuste: 'positivo'\|'negativo', idTipoSaldo, monto, motivo, justificacion, autorizacion?: { userName, password, codigo? } }` |
| POST | `/monederos/reemplazar` | `{ idMonederoAnterior, numeroMonederoNuevo, motivo, transferirSaldo: true, pinActual?, pin? }` |
| POST | `/pos/monederos/cargar` | `{ idCaja, idMonedero, monto }` |
| POST | `/pos/monederos/descargar` | `{ idMonedero, monto, idCaja?, pin? }` |
| GET | `/pos/monederos/{numero}` | saldos y promociones activas |
| POST | `/monederos/{id}/digital/vinculacion` | `{ pin }` → `{ codigo, urlVinculacion?, expira? }` |
| GET | `/monederos/{id}/digital/dispositivos` | |
| POST | `/monederos/digital/dispositivos/{id}/revocar` | `{ motivo }` |
| POST | `/pos/monedero-digital/resolver` | `{ codigoQr }` → `{ idMonedero }` |
| GET | `/catestatusmonedero/list`, `/cattipossaldo/list` | |
| GET | `/pos/turnos/activos?idSala=` | cajas para descarga y traspaso |

Códigos del ajuste: `AJUSTE_REQUIERE_AUTORIZACION` pide `autorizacion`; `CODIGO_2FA_REQUERIDO` pide además `codigo`.

### 11.7 Tesorería (bóveda)

| Método | Endpoint | Body |
|---|---|---|
| GET | `/tesorerias/{page}/{size}`, `/tesorerias/{id}` | |
| GET | `/tesorerias/abierta/creada/sala/{idSala}`, `/tesorerias/resumen/completo/{id}`, `/tesorerias/movimientos/historial/{id}` | el historial puede traer `entraBoveda` 1/0 |
| POST | `/tesorerias` | alta directa (pantalla sin enlace) |
| PATCH | `/tesorerias/{id}` · `/tesorerias/{id}/estatus` | |
| DELETE | `/tesorerias/{id}` | |
| POST | `/tesorerias/abrir` | `{ idSala, fondoInicial, observaciones?, turnosAbrir: [{ idCaja, fondoInicial, idUsuario? }] }` |
| POST | `/tesorerias/cerrar` | `{ idTesoreria, fondoContado, observaciones \| null }` |
| POST | `/tesorerias/reponer` · `/tesorerias/retirar` | `{ idTesoreria, monto, referencia \| null, observaciones \| null }` |
| POST | `/tesorerias/retirar-ganancia` | en servicio, sin pantalla |
| GET | `/catestatustesoreria/list`, `/ledger/saldo/tesoreria/{id}` | |

Una bóveda de un día anterior no admite reponer ni retirar: el front la excluye y la API responde 400 (cambio pendiente de publicar según `CAMBIOS_BACK.md`).

### 11.8 Turnos POS (prefijo `/pos/turnos`)

| Método | Endpoint | Body / query |
|---|---|---|
| GET | `/paginado/{page}/{limit}`, `/list`, `/mi-turno/activo`, `/activos`, `/{id}` | |
| GET | `/resumen/saldos/{id}`, `/movimientos/{id}`, `/consulta/filtrada` | |
| POST | `/abrir` | `{ idCaja, idTesoreria, idEstatusTurno, fondoInicial }` |
| POST | `/cerrar` | `{ fondoContado, observaciones \| null, idCaja? }` |
| POST | `/cerrar-forzado` | `{ idCaja, fondoContado, motivo (5–500), observaciones? }` |
| POST | `/reponer` · `/retirar` | `{ idCaja, monto, motivo }` |
| POST | `/suspender` | `{ idCaja, motivo, efectivoContado }` |
| POST | `/reactivar` | `{ idCaja, observaciones?, idNuevoCajero? }` |
| POST | `/corte-parcial` | `{ efectivoContado, observaciones?, idCaja? }` |
| GET | `/catestatusturno/list` (sin prefijo) | |

### 11.9 Ledger

| Método | Endpoint |
|---|---|
| GET | `/ledger/{page}/{limit}` (en uso) |
| GET | `/ledger/saldo/monedero/{id}`, `/ledger/saldo/caja/{id}`, `/ledger/movimientos/monedero/{id}` (en servicio, sin uso en UI) |
| GET | `/ledger/saldo/tesoreria/{id}` (en uso: saldo actual de la bóveda) |

### 11.10 Promociones (prefijo `/promociones`)

| Método | Endpoint | Notas |
|---|---|---|
| POST / PUT | `/` · `/{id}` | alta y edición |
| GET | `/list`, `/paginado/{page}/{limit}?activa=`, `/{id}` | |
| POST | `/{id}/pausar`, `/{id}/activar` | |
| DELETE | `/{id}` | no procede con bonos activos |
| POST | `/otorgar` | `{ idPromocion, idMonedero, montoDeposito?, montoBonoOverride?, codigoPromo? }` |
| POST | `/otorgar-masivo` | `{ idPromocion, idMonederos[], montoBono?, montoDeposito? }` → `{ exitosos, fallidos, errores[], mensaje }`; revisar `errores` aunque responda bien |
| POST | `/cancelar/{idPromocionAfiliado}` | `{ motivo }` |
| POST | `/convertir/{idPromocionAfiliado}` | |
| GET | `/afiliado/{id}`, `/monedero/{id}`, `/por-vencer?dias=`, `/pendientes-conversion` | |
| GET | `/{idPromocionAfiliado}/rollover`, `/{idPromocionAfiliado}/rollover/historial` | |
| GET | `/reporte?fechaDesde=&fechaHasta=` | `AAAA-MM-DD` |
| GET | `/catestatuspromocion/list` (sin prefijo) | |

Payload (los vacíos **no** se envían): `{ codigo, nombre, descripcion?, tipoNombre?, idSalas[], esPorcentaje (bool), porcentajeBono? | montoFijo?, montoMinDeposito?, montoMaxBono?, multiplicadorRollover, diasParaCompletar, fechaInicio?, fechaFin?, soloNuevosAfiliados (bool), limiteUsosPorAfiliado?, limiteUsosTotal?, idNivelVIPMinimo?, visible (bool), requiereCodigoPromo (bool), codigoPromo?, terminosCondiciones?, activa (bool) }`.

### 11.11 Monitoreo (servicio sin uso en UI)

La pantalla usa `GET /salas/list`. El servicio `monitoreo` (`/monitoreo/*`) es legado sin uso.

### 11.12 Tablero de Sala, PIN y RB

| Método | Endpoint | Body / notas |
|---|---|---|
| GET | `/dashboard/sala` | montos en **centavos**; `turnosAbiertos`, `tesorerias`, `sesionesAbiertas`, `maquinasSinComunicacion`, `cuadra` |
| POST | `/sesiones-juego/{id}/cierre-manual` | `{ motivo (≥5), montoRetiradoCentavos }` |
| PATCH | `/salas/{id}/exige-pin` | `{ exigePin: boolean }` |
| POST | `/maquinas/{id}/rb/codigo-enrolamiento` | `{ codigo, venceEn }` |
| POST | `/maquinas/{id}/rb/revocar` | `{ revocados }` |

---

## 12. Gráficas y mapas

- Gráficas de negocio con **DevExtreme `dx-chart`**, tema oscuro, palette `['#00acc1', '#2979ff', '#e40041']`, datos tipados en un modelo junto al feature (como `dashboard-kpis.model.ts`).
- Mapas con **Google Maps JS nativo** ya cargado desde `main.ts` (esperar `window.google.maps`), estilos oscuros, pin `#ff1a5b` (salas) o imagen según la licencia (monitoreo). Coordenadas con 8 decimales; centro por defecto CDMX `19.4326, -99.1332`.

---

## 13. Responsive

1. `container-fluid` + grid Bootstrap (`col-12`, `col-md-*`, `col-lg-*`, `col-xl-*`).
2. `@media` en el SCSS del componente cuando el grid no baste (POS, bóveda, turnos, afiliados, dashboard, monitoreo).
3. DataGrid con `columnHidingEnabled`; en móvil se aceptan scroll horizontal y columnas ocultas.
4. Validar escritorio y 640–768 px en pantallas de operación.

---

## 14. Divergencias conocidas código ↔ contrato

Estado actual que **no** cumple este contrato. No se corrige sin petición explícita (§2).

| Tema | Estado en código |
|---|---|
| Abrir y cerrar turno | sin botón en Ap. Turnos ni POS; solo desde Bóveda |
| Acciones de rol sin aplicar | `verBitacora`, `cargarMonedero`, `gestionarMonedero`, `retirarTesoreria`, `otorgarBonoVentanilla`, `gestionarBonosAvanzado`, `canjearPuntos` |
| Rol reutilizado | reponer/retirar bóveda usan `cerrarTesoreriaDelDia` |
| Validación solo al abrir | traspaso, reemplazo y cambio de estatus de monedero no repiten la validación al guardar |
| Textos de rol/API en UI | `lista-monederos.component.html` ("solo Gerente", 110 y 730), `lista-afiliados.component.ts` ("según el servidor", 525, 611 y 683) |
| Menú | no se filtra por rol |
| `actualizar()` sin `return` | módulos, permisos, roles |
| Cargando global | falta en Bóveda, Turnos, POS, traspaso y acciones de seguridad |
| Grid homologado | falta en Bóveda, Turnos, Transacciones y Promociones |
| Transacciones | columnas sin `dataField` |
| Cajas | `idEstatusCaja` por defecto también al editar |
| RFC cliente | máximo 12 caracteres |
| Cajas: zona | no se filtra por la sala elegida |
| Máquinas y Monederos | alerta genérica de campos faltantes |
| `/lealtad` | en menú sin ruta |
| `::ng-deep` global | transacciones, recarga |

---

## 15. Checklist para trabajo nuevo

- [ ] Es exactamente lo pedido; sin cambios colaterales.
- [ ] Module + routing + lazy en `pages-routing` + ítem de menú con id único (si aplica).
- [ ] Servicio en `shared/services` con URLs bajo `API_SECURITY`.
- [ ] Lista según §8: sin líneas de columna, vacíos `--`, todas las columnas con `dataField`.
- [ ] Formulario según §9, con `return` al ser inválido y vista previa solo donde corresponde.
- [ ] Cargando → mínimo 1 s → alerta, en guardar y en acciones.
- [ ] Errores con `mensajeError`.
- [ ] Acciones sensibles en `RolAccesoService` y validadas según §6.3.
- [ ] Operaciones de dinero agregadas a la idempotencia (§10.4).
- [ ] Title Case, en español, sin citar API, endpoints ni roles.
- [ ] Responsive revisado y cambio visto en el navegador local, sin guardar en producción.
- [ ] **`como-funciona.md`**: sección del módulo y renglón en el Registro de cambios.
- [ ] `contexto.md` y endpoints de §11 al día.
