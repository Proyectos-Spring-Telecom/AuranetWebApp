# AuraNet — Cómo Funciona Cada Cosa

Explica, en lenguaje sencillo, **cómo funciona hoy cada módulo** del frontend: para qué sirve, quién puede usarlo, qué pasa paso a paso, con qué se conecta y qué límites tiene.

Es un documento **vivo**: cada cambio que se haga en el sistema se refleja aquí (ver [Cómo se mantiene](#cómo-se-mantiene-este-documento) y el [Registro de cambios](#registro-de-cambios)).

| Documento | Responde a |
|---|---|
| **`como-funciona.md`** (este) | ¿Cómo funciona este módulo y qué pasa cuando presiono esto? |
| `contexto.md` | ¿Cómo está construido? Campos, columnas, archivos, estilos y hallazgos |
| `contrato.md` | ¿Qué reglas se siguen y qué endpoints se consumen? |

Última revisión completa contra el código: **16 de diciembre de 2026**, rama `main`, commit `cc658bd`. La revisión fue leyendo el código; no se ejecutaron operaciones contra la API.

---

## Índice

**Lo general**
1. [El negocio en una página](#1-el-negocio-en-una-página)
2. [Lo que funciona igual en todos los módulos](#2-lo-que-funciona-igual-en-todos-los-módulos)
3. [Quién puede hacer qué](#3-quién-puede-hacer-qué)

**Acceso**
4. [Entrar al sistema](#4-entrar-al-sistema)

**Principal**
5. [Tablero](#5-tablero) · 6. [Módulos](#6-módulos) · 7. [Permisos](#7-permisos) · 8. [Roles](#8-roles) · 9. [Clientes](#9-clientes) · 10. [Bitácora](#10-bitácora) · 11. [Usuarios](#11-usuarios)

**Organización**
12. [Salas](#12-salas) · 13. [Distribución de la sala](#13-distribución-de-la-sala) · 14. [Zonas](#14-zonas) · 15. [Máquinas](#15-máquinas) · 16. [Cajas](#16-cajas) · 17. [Afiliados](#17-afiliados) · 18. [Monederos](#18-monederos)

**Operación**
19. [Bóveda](#19-bóveda) · 20. [Ap. Turnos](#20-ap-turnos) · 21. [Tablero de Sala](#21-tablero-de-sala) · 22. [Transacciones](#22-transacciones) · 23. [POS](#23-pos)

**Gestión comercial, programas y cuenta**
24. [Promociones](#24-promociones) · 25. [Monitoreo](#25-monitoreo) · 26. [Lealtad](#26-lealtad) · 27. [Perfil](#27-perfil)

**Seguimiento**
28. [Lo que existe en código pero no se puede usar](#28-lo-que-existe-en-código-pero-no-se-puede-usar)
29. [Cómo se mantiene este documento](#cómo-se-mantiene-este-documento)
30. [Registro de cambios](#registro-de-cambios)

---

## 1. El negocio en una página

AuraNet administra casinos. Todo cuelga del **cliente** (la empresa operadora):

```
Cliente
 ├─ Usuarios (cada uno con un rol y, si opera en piso, una sala)
 └─ Salas
     ├─ Zonas ── Máquinas
     ├─ Cajas
     ├─ Bóveda del día
     └─ Afiliados (jugadores) ── Monederos
```

**Un día de operación, de principio a fin:**

1. **Abrir la bóveda** de la sala con el dinero del día. En el mismo paso se eligen las cajas que abren turno y con cuánto dinero arranca cada una.
2. **Cargar monederos** en el POS: el jugador entrega efectivo, la caja lo recibe y el monedero sube de saldo.
3. El jugador **juega** en las máquinas; se abren y cierran sesiones de juego.
4. Durante el día se **repone o retira** efectivo entre bóveda y cajas, y se hacen **cortes parciales**.
5. El jugador cobra: se **descarga** el monedero y la caja entrega el efectivo.
6. **Cerrar la bóveda**: primero se cierra cada turno (su efectivo regresa a la bóveda) y después se cuenta y cierra la bóveda.

Cada movimiento de dinero queda en **Transacciones** (el ledger) y el **Tablero de Sala** compara contra él para avisar si algo no cuadra.

**Para que exista una operación, antes tiene que existir, en este orden:** cliente → sala → zona → caja y máquinas → afiliado → monedero → bóveda abierta con turno.

---

## 2. Lo que funciona igual en todos los módulos

### 2.1 Listados

- La información llega **de 20 en 20 registros**; al cambiar de página se pide la siguiente a la API.
- **El buscador y los filtros de columna trabajan solo sobre la página cargada.** Si el registro está en otra página, no aparece hasta llegar a ella. Es una decisión tomada, no una falla.
- **Contraer Grid** abre o cierra grupos. Para agrupar se arrastra un encabezado a la franja superior; si no hay grupos, avisa.
- **Restablecer** quita agrupación y filtros, vuelve a la primera página y recarga.
- Un dato vacío se muestra como `--`.
- Los totales de arriba son: **Registrados** (total en la API), **Activos en Página** (de los 20 visibles) y **Página**.

### 2.2 Guardar un registro

1. **Guardar** revisa los campos obligatorios. Si falta algo, sale una alerta con la lista. Cada renglón se puede presionar: cierra la alerta, baja hasta el campo y lo resalta.
2. Si el módulo lo requiere, se valida el **rol**.
3. Si el módulo tiene **vista previa**, se muestra el resumen y se confirma.
4. Aparece el **cargando** (mínimo 1 segundo).
5. **Si salió bien:** regresa al listado, termina el cargando y aparece "¡Operación Exitosa!".
6. **Si falló:** termina el cargando, aparece el mensaje real de la API y **se queda en el formulario** con lo capturado.

**Vista previa solo en:** Clientes, Usuarios, Zonas, Salas, Cajas, Afiliados y Monederos. Módulos, Roles, Permisos, Máquinas y Promociones guardan directo.

### 2.3 Activar y desactivar

Pide confirmación, muestra el cargando, cambia el estatus, recarga el listado y avisa. Desactivar no borra: el registro queda como **Inactivo**.

### 2.4 Archivos e imágenes

Se suben **en cuanto se eligen**, no al guardar. El formulario solo guarda la dirección del archivo. Si se rebasa el tamaño permitido, avisa y no sube.

### 2.5 Errores de la API

| Qué pasa | Qué ve el usuario |
|---|---|
| La API responde con un mensaje | Ese mismo mensaje |
| No hay conexión | "No hay conexión con el servidor. Intenta de nuevo." |
| El registro no existe o es de otro cliente | "No encontrado." |
| La sesión venció (401) | Se cierra la sesión y vuelve al login |
| Falta configurar el segundo factor | Lo lleva a Configura tu Segundo Factor |

### 2.6 Protección contra cobros dobles

Las operaciones de dinero (cargar, descargar, traspasar, ajustar, reemplazar, bóveda, turnos, bonos y cierre manual) llevan una **clave única** por intento. Si se presiona dos veces o se reintenta la misma operación por un corte de red, se manda la misma clave para que la API la reconozca y no la aplique dos veces. La clave se renueva cuando la operación termina bien o cuando la API la rechaza.

### 2.7 Usuarios de sala

Gerente, Jefe de Sala, Cajero y Técnico trabajan en **su** sala. El front quita la sala y el cliente de los envíos cuando son los mismos de la sesión, porque la API los toma del usuario.

### 2.8 PIN del monedero

Cada sala decide si lo exige (Salas → **Exigir PIN**). Con el PIN activo lo piden la descarga, el traspaso, el reemplazo y la vinculación del teléfono. Son de 4 a 6 dígitos y se borra del formulario después de cada intento. Si no se puede saber la configuración de la sala, se asume que **sí** lo exige.

---

## 3. Quién puede hacer qué

**Roles:** 1 SA · 2 Dev · 3 Cliente · 4 Administrador · 5 Gerente · 6 Jefe de Sala · 7 Cajero · 8 Técnico.

Cuando alguien intenta algo que no le toca, sale una alerta con **su rol actual** y **los roles que sí pueden**.

| Acción | SA | Dev | Cliente | Admin. | Gerente | Jefe de Sala | Cajero | Técnico |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Guardar salas y cajas | | | ✔ | | | | | |
| Reiniciar contraseña o segundo factor de un usuario | ✔ | | ✔ | ✔ | ✔ | | | |
| Exigir PIN en la sala | | | | | ✔ | | | |
| Enrolar o revocar RB de máquina | | | | | ✔ | | | ✔ |
| Registrar o editar afiliados | | | | | ✔ | ✔ | ✔ | |
| Bloquear y desbloquear afiliados | | | | | ✔ | ✔ | | |
| Registrar autoexclusión | | | | | ✔ | ✔ | ✔ | |
| Cancelar autoexclusión | | | | | ✔ | ✔ | | |
| Cambiar nivel VIP | | | | | ✔ | | | |
| Ver cumpleañeros | ✔ | ✔ | ✔ | ✔ | | | | |
| Descargar, traspasar y reemplazar monedero | | | | | | | ✔ | |
| Vincular teléfono al monedero | | | | | | | ✔ | |
| Revocar teléfono del monedero | | | | | ✔ | | | |
| Ajustar saldo de monedero | | | | | ✔ | | | |
| Cambiar estatus de monedero | | | | | ✔ | ✔ | | |
| Abrir, cerrar, reponer y retirar bóveda | | | | | ✔ | ✔ | | |
| Reponer, retirar, suspender y reactivar turno | | | | | ✔ | ✔ | | |
| Corte parcial | | | | | | | ✔ | |
| Cierre forzado de turno | | | | | ✔ | | | |
| Registrar o editar promociones | ✔ | ✔ | | ✔ | ✔ | | | |
| Ver Tablero de Sala | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | | |
| Cierre manual de sesión de juego | | | | | ✔ | | | |

**Muy importante:** el menú **no** se filtra por rol. Todos ven todos los módulos; el control aparece al intentar la acción. Lo que no está en la tabla (por ejemplo, crear usuarios, zonas o máquinas, ver la bitácora, cargar un monedero u otorgar bonos) **no lo valida el front**: si el usuario no puede, lo rechaza la API y se ve su mensaje.

---

## 4. Entrar al sistema

### 4.1 Iniciar sesión — `/login`

1. Se escribe correo y contraseña.
2. La API responde una de estas cosas:
   - **Todo bien** → "¡Apuesta Ganadora!" y entra al Tablero.
   - **Pide segundo factor** → pantalla *Verificación en Dos Pasos*.
   - **Contraseña temporal** → lleva a *Cambiar Contraseña*.
   - **Segundo factor obligatorio sin configurar** → lleva a *Configura tu Segundo Factor*.
   - **Error** → muestra el motivo (usuario, contraseña, demasiados intentos) sin recargar.

### 4.2 Verificación en dos pasos

- Se elige **App de Autenticación** (6 dígitos) o **Código de Respaldo** (`XXXX-XXXX`, un solo uso).
- Código incorrecto o ya usado: se queda en la pantalla para intentar otra vez.
- Si venció el tiempo, regresa a correo y contraseña.

### 4.3 Configura tu Segundo Factor — `/account/segundo-factor`

1. **Escanear** el QR con la app autenticadora (o copiar la clave manual).
2. **Confirmar** con el código de 6 dígitos.
3. **Guardar los 10 códigos de respaldo**: copiar o descargar en `.txt`. Solo se muestran en ese momento.

Si ya estaba activo, la pantalla lo dice y ofrece entrar o volver al login.

### 4.4 Cambiar contraseña — `/account/cambiar-contrasena`

Se abre cuando se entró con una contraseña temporal. La temporal viaja sola desde el login, en memoria. La nueva debe llevar mayúscula, minúscula, número y símbolo, y tener de 7 a 15 caracteres. Al terminar sigue al segundo factor o al Tablero.

### 4.5 Olvidé mi contraseña — `/account/reset-password`

Se escribe el correo, la API inicia la recuperación y el cambio se termina en `/account/signup` con el token recibido.

### 4.6 La sesión

Vive en la pestaña del navegador (`sessionStorage`): al cerrar la pestaña, se pierde. **Cerrar Sesión** está en el menú del avatar.

**Archivos:** `account/auth/*`, `core/services/auth.service.ts`, `shared/services/segundo-factor.service.ts`.

---

## 5. Tablero

**Ruta:** `/dashboard` · **Para qué sirve:** ver cómo va el negocio en un periodo.

**Cómo funciona**
1. Abre con la **semana actual** (lunes a domingo) y el cliente de la sesión.
2. Se cambia el periodo con Hoy, Semana Actual, Mes Actual o fechas a mano; se puede elegir otro cliente.
3. **Aplicar** pide los datos y los números se animan.

**Qué muestra:** ingreso bruto y neto, jugadores activos, pago a jugadores, flujo de efectivo, apuestas contra premios, bonos, sesiones, tendencia de la sala, las cinco máquinas con más apuestas y promociones por estatus.

- **Ingreso bruto** = lo apostado menos los premios. **Ingreso neto** = el bruto menos los bonos.

**Quién puede:** cualquiera con sesión; el front no limita el selector de cliente.
**Se alimenta de:** Monederos, Máquinas y Promociones. **Archivos:** `pages/dashboards/default`, `dashboard.service.ts`.

---

## 6. Módulos

**Ruta:** `/modulos` · **Para qué sirve:** catálogo de las secciones del sistema. Cada permiso pertenece a un módulo.

**Cómo funciona:** se registra nombre y descripción. Se edita, activa o desactiva desde el listado.

**Se conecta con:** Permisos (lista de módulos) y Usuarios (los permisos se agrupan por módulo).
**Límite actual:** al **editar**, si falta un campo avisa, pero de todos modos envía la información.
**Archivos:** `pages/modulos`, `modulos.service.ts`.

---

## 7. Permisos

**Ruta:** `/permisos` · **Para qué sirve:** catálogo de permisos que se asignan a los usuarios.

**Cómo funciona:** se elige el módulo y se captura nombre y descripción.

**Ojo:** los permisos se guardan en el usuario, pero **el front todavía no los usa** para mostrar u ocultar nada. Lo que manda en pantalla es el **rol**.
**Límite actual:** el mismo de Módulos al editar.
**Archivos:** `pages/permisos`, `permisos.service.ts`.

---

## 8. Roles

**Ruta:** `/roles` · **Para qué sirve:** catálogo de roles (nombre y descripción).

**Ojo:** lo que puede hacer cada rol (sección 3) está escrito en `rol-acceso.service.ts` por **id** de rol. Crear un rol nuevo aquí no le da acciones en el front hasta agregarlo en ese archivo.
**Límite actual:** el mismo de Módulos al editar.
**Archivos:** `pages/roles`, `roles.service.ts`.

---

## 9. Clientes

**Ruta:** `/clientes` · **Para qué sirve:** las empresas que operan los casinos. Es el primer registro de todo.

**Cómo funciona**
1. Se captura información general, dirección, encargado y documentos.
2. El tipo de persona cambia el formulario: en **Moral** se pide Razón Social y no apellidos; en **Física**, nombre y apellido paterno.
3. Son obligatorios la constancia fiscal, el comprobante de domicilio y el acta constitutiva (3 MB cada uno). El logotipo debe medir **707 × 353 px** y pesar hasta 5 MB.
4. Se revisa la vista previa y se guarda.

**En el listado**, los documentos se abren en un visor sin salir de la pantalla.

**Detalles**
- Puede depender de otro cliente (**Cuenta Padre**).
- Al editar, el RFC solo se envía si cambió.

**Límite actual:** el RFC acepta **12 caracteres**, los de persona moral; el de persona física tiene 13 y no cabe.
**Se conecta con:** Usuarios, Salas, Zonas, Máquinas y Tablero.
**Archivos:** `pages/clientes`, `clientes.service.ts`, `shared/ui/documentos-celda`.

---

## 10. Bitácora

**Ruta:** `/bitacora` · **Para qué sirve:** saber quién hizo qué. Solo consulta.

Muestra módulo, acción (Crear, Actualizar, Eliminar), usuario, descripción y fecha en hora local.

**Quién puede:** la acción `verBitacora` está definida para los roles 1 a 5, pero la pantalla **no la valida** todavía; la restricción la pone la API.
**Archivos:** `pages/bitacora`, `bitacora.service.ts`.

---

## 11. Usuarios

**Ruta:** `/usuarios` · **Para qué sirve:** dar acceso a las personas, con su rol, cliente, sala y permisos.

**Alta**
1. Datos personales, correo (será su usuario) y teléfono.
2. Rol, cliente y sala.
3. Contraseña, con requisitos que se iluminan al cumplirse.
4. Foto opcional (3 MB).
5. Permisos por módulo: se enciende el módulo completo o permiso por permiso. Sin ningún permiso sale "¡Faltan Permisos!".
6. Vista previa y guardar.

**Edición:** el correo no cambia y la contraseña no se muestra.

**Acciones del listado**

| Botón | Qué hace |
|---|---|
| Reiniciar contraseña | Genera una contraseña temporal. Se muestra **una sola vez**, con botón Copiar. El usuario deberá cambiarla al entrar |
| Reiniciar segundo factor | Para teléfono perdido. El usuario vuelve a vincular su app en el próximo acceso |

**Quién puede:** esos dos botones, SA, Cliente, Administrador y Gerente. Crear y editar no se valida en el front.
**Archivos:** `pages/usuarios`, `usuario.service.ts`, `acciones-seguridad.service.ts`.

---

## 12. Salas

**Ruta:** `/salas` · **Para qué sirve:** los casinos físicos de cada cliente.

**Alta**
1. Solo el **cliente** es obligatorio; lo demás (dirección, metros, capacidad, licencia, contrato, documentos) es opcional.
2. Al guardar se abre el **mapa** para marcar la ubicación. El pin se puede arrastrar.
3. Se valida el rol: **solo Cliente**.
4. Vista previa y guardar.
5. Pregunta **"¿Configurar Distribución?"**: ir al plano o dejarlo para después.

**Acciones del listado**

| Botón | Qué hace |
|---|---|
| Distribución | Abre el plano de la sala (sección 13) |
| Mapa | Muestra la ubicación |
| Exigir PIN | Enciende o apaga el PIN del monedero en la sala. Solo Gerente |

**Se conecta con:** Zonas, Máquinas, Cajas, Afiliados, Bóveda. La ubicación y el vencimiento de licencia se ven en **Monitoreo**.
**Archivos:** `pages/salas`, `salas.service.ts`.

---

## 13. Distribución de la sala

**Ruta:** `/salas/distribucion/:idSala` · **Para qué sirve:** dibujar el plano con las zonas y máquinas de la sala.

**Cómo funciona**
1. A un lado están las **Máquinas** y **Zonas** de la sala, separadas en *Colocar* y *En el Plano*.
2. Se colocan en el lienzo, se mueven y las zonas cambian de tamaño desde sus bordes. Hay zoom, centrar, minimapa y *Limpiar Plano*.
3. Al soltar una máquina dentro de una zona, queda en esa zona. Las que quedan afuera se guardan como **máquinas sin zona**.
4. **Guardar** envía el plano completo y regresa a Salas.

**Límite actual:** se guarda la posición de las máquinas, y posición y tamaño de las zonas. La rotación y el nombre cambiados en el plano no se guardan.
**Depende de:** que la sala ya tenga zonas y máquinas registradas.
**Archivos:** `pages/salas/distribucion-sala`, que reutiliza el lienzo de `pages/zonas/agregar-zona`.

---

## 14. Zonas

**Ruta:** `/zonas` · **Para qué sirve:** dividir la sala en áreas (por ejemplo, VIP o Fumar).

**Cómo funciona:** se elige cliente y después sala (aparecen solo las de ese cliente), el tipo de zona y las medidas en metros; opcionalmente nivel y capacidades. La vista previa la dibuja como parte del piso.

**Se conecta con:** Máquinas, Cajas y Distribución.
**Archivos:** `pages/zonas`, `zona.service.ts`.

---

## 15. Máquinas

**Ruta:** `/maquinas` · **Para qué sirve:** inventario de máquinas de juego.

**Cómo funciona:** obligatorios número de serie, cliente, sala, tipo, fabricante y estatus. Lo demás (zona, fechas, costo, porcentaje de pago, denominaciones, red, imágenes de hasta 5 MB) es opcional. Guarda directo, sin vista previa.

**Conectar el RB (dispositivo de la máquina)**
1. **Enrolar RB** genera un código de un solo uso con cuenta regresiva.
2. El técnico lo captura en el dispositivo.
3. **Revocar RB** lo desconecta.

**Quién puede:** RB, Gerente y Técnico. Alta y edición no se valida en el front.
**Se conecta con:** Distribución, Tablero (máquinas estrella) y Tablero de Sala (en juego o sin comunicación).
**Archivos:** `pages/maquinas`, `maquinas.service.ts`, `acciones-seguridad.service.ts`.

---

## 16. Cajas

**Ruta:** `/cajas` · **Para qué sirve:** los puntos de cobro de la sala.

**Cómo funciona:** se elige sala y zona, código, nombre y tipo; opcionalmente límite de efectivo y si requiere arqueo. Vista previa y guardar.

Hay **dos estatus distintos**: *Estatus de Caja* (abierta, cerrada, suspendida, mantenimiento, disponible), que cambia con la operación, y *Estatus* (activo o inactivo), que se cambia en este listado.

**Quién puede:** guardar, solo Cliente.
**Límites actuales**
- La lista de zonas muestra las de **todas** las salas: hay que cuidar que sea de la sala elegida.
- Al editar se vuelve a enviar el estatus de caja por defecto, aunque la caja tuviera otro.

**Se conecta con:** Bóveda (las cajas disponibles abren turno), Turnos y POS.
**Archivos:** `pages/cajas`, `cajas.service.ts`.

---

## 17. Afiliados

**Ruta:** `/afiliados` · **Para qué sirve:** los jugadores registrados.

**Alta o edición:** obligatorios sala, tipo y número de identificación, nombre, apellido paterno, fecha de nacimiento, sexo y estatus. Se valida el rol, se revisa la vista previa y se guarda. Al editar no cambia de sala.

**Vistas del listado:** todos, **Solo Inactivos** (sin actividad) y **Cumpleañeros** de hoy o del mes.

**Acciones**

| Acción | Cómo funciona |
|---|---|
| Resumen | Saldos, actividad, promociones y juego responsable |
| Monederos | Los monederos del jugador |
| Nivel VIP | Nuevo nivel y motivo |
| Bloquear | Motivo y fecha fin, de hoy en adelante. Se puede desbloquear antes |
| Autoexclusión | El jugador pide no jugar: motivo y **mínimo 30 días**. Aparece solo si no tiene una vigente |
| Cancelar autoexclusión | Termina la vigente |

**Bloqueo contra autoexclusión:** el bloqueo lo decide la sala; la autoexclusión la pide el jugador.

**Se conecta con:** Monederos (todo monedero es de un afiliado) y Promociones (nivel VIP mínimo, solo nuevos).
**Límite actual:** tres mensajes de éxito dicen "según el servidor", contra la regla de textos.
**Archivos:** `pages/afiliados`, `afiliados.service.ts`.

---

## 18. Monederos

**Ruta:** `/monederos` · **Para qué sirve:** la cuenta de dinero del jugador.

**Tres saldos separados:** *efectivo* (se puede cobrar), *promocional* (bonos; se juega, pero no se cobra hasta cumplir el rollover) y *puntos*.

### Alta y edición
Se elige el afiliado y el número; opcionalmente RFID, alias y PIN. Si el afiliado ya tiene un monedero principal, el nuevo queda como no principal. Nace **Activo**. Al editar no se cambia el afiliado ni el estatus.

### Centro de Operaciones

| Operación | Cómo funciona | Quién |
|---|---|---|
| Consultar saldo | Los tres saldos, el total y las promociones activas con su avance | Todos |
| Monederos por afiliado | Los monederos de un jugador | Todos |
| Ver todos los estatus | Incluye los que no están activos | Todos |
| **Descargar** | Caja con turno abierto, monedero, monto y PIN. Sale solo del saldo en efectivo y la caja entrega el dinero | Cajero |
| **Traspasar** | Afiliado, monedero de origen y de destino (distintos), monto y PIN; la caja con turno es opcional | Cajero |
| **Ajustar saldo** | Agregar o quitar, tipo de saldo, monto, motivo del catálogo y justificación | Gerente |

**Ajuste con segunda autorización:** si el monto supera el tope, la API lo pide y aparecen los campos de otra persona que autorice (usuario y contraseña). Si esa persona tiene segundo factor, también su código. Esos datos no se conservan.

### Acciones por fila

| Acción | Cómo funciona | Quién |
|---|---|---|
| Historial | Movimientos del monedero | Todos |
| Cambiar estatus | Nuevo estatus y motivo. **Cancelado es definitivo** y pide doble confirmación | Gerente, Jefe de Sala |
| Reemplazar | Tarjeta perdida o dañada: número nuevo, motivo y PIN actual. **Siempre pasa los tres saldos** al nuevo | Cajero |
| Monedero digital | Ver y vincular teléfonos | Ver abajo |

### Monedero digital
1. El Cajero escribe el PIN del monedero y genera un código con cuenta regresiva.
2. El jugador lo captura en la app **AuraNet Wallet** y su teléfono queda vinculado.
3. En el POS puede pagar mostrando el **QR** del teléfono.
4. Si lo pierde, el Gerente **revoca** el teléfono con un motivo.

**Se conecta con:** POS (carga), Turnos (caja con turno), Promociones (bonos), Transacciones.
**Archivos:** `pages/monederos`, `monederos.service.ts`, `pin-sala.service.ts`.

---

## 19. Bóveda

**Ruta:** `/tesoreria` · **Para qué sirve:** resguardar el efectivo de la sala durante el día. En la API se llama *tesorería*; en pantalla siempre **Bóveda**.

### Abrir bóveda — `/tesoreria/abrir-boveda`
Asistente de 4 pasos:
1. **Sala.**
2. **Dinero** con el que abre, y una nota.
3. **Cajas que abren turno:** al menos una, cada una con su dinero inicial y, si se quiere, su cajero.
4. **Revisar y confirmar.**

Al confirmar quedan abiertos **la bóveda y los turnos** a la vez. Solo aparecen las cajas disponibles de esa sala.

> Hoy este es el **único lugar de la pantalla donde se abren turnos**.

### Durante el día
- **Reponer:** entra efectivo a la bóveda. **Retirar:** sale de ella. Las opciones muestran cuánto hay ahora.
- **Saldo Actual** en el listado se consulta en vivo para las bóvedas abiertas.
- **Historial:** cada movimiento con entrada o salida y el saldo que dejó.
- **Resumen** y **Bóveda abierta de la sala:** consulta rápida.

### Bóveda caducada
Si quedó abierta de un día anterior, **ya no se puede reponer ni retirar**: hay que cerrar sus turnos, cerrarla y abrir la de hoy.

### Cerrar bóveda
1. Se elige la bóveda abierta.
2. **Si tiene turnos abiertos, primero se cierran**, ahí mismo: se cuenta el efectivo de cada caja y regresa a la bóveda. Para el Gerente es un cierre forzado y pide un motivo de al menos 5 letras.
3. Sin turnos abiertos, el sistema propone lo que debería haber. Se confirma o se corrige con lo contado.
4. Se cierra y queda registrada la diferencia.

**Quién puede:** Gerente y Jefe de Sala para abrir, cerrar, reponer y retirar.
**Límite actual:** *Eliminar bóveda* no valida rol en el front. *Retirar* usa la regla de cerrar bóveda, aunque exista una regla propia que la deja solo al Gerente.
**Archivos:** `pages/tesoreria`, `tesoreria.service.ts`.

---

## 20. Ap. Turnos

**Ruta:** `/turnos` · **Para qué sirve:** seguir y operar los turnos de caja. Un turno es una caja abierta, con un cajero y un fondo.

| Operación | Cómo funciona | Quién |
|---|---|---|
| Mi turno | El turno abierto de quien consulta | Todos |
| Turnos activos | Los turnos en curso | Todos |
| Reponer efectivo | Pasa dinero de la bóveda a la caja, con motivo | Gerente, Jefe de Sala |
| Retirar efectivo | Regresa dinero de la caja a la bóveda, con motivo | Gerente, Jefe de Sala |
| Suspender | Pausa el turno sin cerrarlo; se cuenta el efectivo | Gerente, Jefe de Sala |
| Reactivar | Continúa un turno suspendido | Gerente, Jefe de Sala |
| Corte parcial (Corte X) | Compara lo contado contra lo esperado **sin cerrar** | Cajero |

**En el listado:** detalle, resumen con saldos y movimientos de cada turno. También se ven el fondo actual y el último movimiento. Un turno abierto de una bóveda de otro día se marca como caducado.

**Diferencia:** lo contado menos lo esperado. Cero es *cuadrado*, positiva *sobrante*, negativa *faltante*.

**Límites actuales**
- **No hay botones para abrir ni cerrar turno en esta pantalla.** Se abren al abrir la bóveda y se cierran al cerrarla. Por eso un **Cajero no puede cerrar su propio turno desde el front**, aunque la regla existe.
- *Reactivar* solo ofrece cajas con turno suspendido que estén en la página cargada del listado.

**Se conecta con:** Bóveda, Cajas, POS, Monederos y Tablero de Sala.
**Archivos:** `pages/turnos`, `turnos.service.ts`.

---

## 21. Tablero de Sala

**Ruta:** `/tablero-sala` · **Para qué sirve:** ver en vivo dónde está el dinero de la sala y si cuadra. Se actualiza solo **cada minuto**.

**Qué muestra**
- **Efectivo en operación** = cajas + bóveda + retenido en máquinas, con el porcentaje de cada uno.
- **Cuadre contra el ledger:** compara el saldo de cada caja y bóveda contra sus movimientos registrados y avisa cuántos no coinciden.
- Bóvedas abiertas, cajas con turno, máquinas en juego y máquinas sin comunicación.
- Sesiones de juego abiertas o en revisión.

**Cierre manual de una sesión:** cuando una máquina se quedó trabada, el Gerente verifica el crédito en la máquina, captura el monto y un motivo de al menos 5 letras, y la sesión se cierra.

**Quién puede:** verlo, roles 1 a 6. Cierre manual, Gerente.
**No confundir con** el *Tablero* (sección 5), que es de resultados por periodo.
**Archivos:** `pages/operacion-sala`, `operacion-sala.service.ts`.

---

## 22. Transacciones

**Ruta:** `/transacciones` · **Para qué sirve:** el libro de movimientos de dinero. Solo consulta.

Cada renglón dice monto, de dónde salió, a dónde llegó, quién lo hizo, cuándo, tipo de movimiento, tipo de saldo y concepto. Se alimenta solo: cada carga, descarga, traspaso, ajuste o movimiento de bóveda genera el suyo.

**Límite actual:** los filtros y la agrupación por columna no funcionan en este listado, porque sus columnas no están ligadas al dato.
**Archivos:** `pages/transacciones`, `transacciones.service.ts`.

---

## 23. POS

**Ruta:** `/recarga` · **Para qué sirve:** cargar dinero al monedero del jugador.

**Cómo funciona**
1. **Jugador:** se busca el monedero o se lee el **QR** del teléfono. El QR sirve una vez y vence.
2. **Caja de origen:** solo aparecen las que tienen **turno abierto**. Si no hay, avisa.
3. **Monto:** se escribe o se usan las fichas de 100, 500, 1K, 2K y 5K.
4. **Confirmar Carga.** Al terminar lleva a Transacciones.

**Límites actuales**
- La pantalla **no valida el rol** antes de cargar (la regla dice Cajero); lo resuelve la API.
- Abrir turno, cerrar turno, descargar y consultar saldo están programados en esta pantalla, pero **no tienen botón**.

**Archivos:** `pages/recarga`, `monederos.service.ts`, `acciones-seguridad.service.ts`.

---

## 24. Promociones

**Ruta:** `/promociones` · **Para qué sirve:** crear bonos, otorgarlos a jugadores y darles seguimiento.

### Conceptos
- **Bono:** saldo promocional, por **porcentaje** de la carga o **monto fijo**.
- **Rollover:** cuánto debe apostar el jugador antes de cobrarlo. Bono de $1,000 con rollover 5x = apostar $5,000.
- **Días para completar:** plazo para cumplir el rollover.
- **Convertir:** pasar el bono cumplido a efectivo.

### Crear o editar
Código, nombre, tipo, salas, bono, mínimo de carga, tope, rollover, vigencia, límites de uso, nivel VIP mínimo y si pide código. Mientras se captura, un **ejemplo con una carga de $1,000** muestra el resultado. Sin salas elegidas aplica en todas.

**Rangos:** porcentaje 1 a 500, rollover 1 a 100, días 1 a 365.

### Estatus
**Activa** (se puede otorgar) · **Pausada** (detenida a mano) · **Programada** (aún no inicia) · **Vencida** (pasó su fecha).

### Catálogo
Editar, ver detalle, **otorgar**, pausar o activar y eliminar. No se puede eliminar con bonos activos.

### Otorgar un bono
1. A **un jugador** o a **varios**.
2. Si es por porcentaje, se captura la carga y calcula el bono respetando el tope. También se puede escribir a mano.
3. A varios: si algunos fallan, los demás sí se otorgan y se listan los errores por monedero.

### Bonos otorgados

| Pestaña | Para qué |
|---|---|
| Por Jugador | Bonos de un monedero o afiliado |
| Por Vencer | Bonos activos que vencen pronto |
| Por Convertir | Rollover completo, listos para efectivo |
| Reporte | Totales por estatus y periodo |

En cada bono se ve el **avance del rollover** con sus apuestas, se **convierte** si ya cumplió, o se **cancela** con motivo (se revierte el saldo promocional).

**Quién puede:** crear y editar, SA, Dev, Administrador y Gerente. Otorgar, pausar, eliminar, convertir y cancelar no se valida en el front.
**Pendiente de la API:** Por Vencer, Por Convertir, Reporte y otorgar a varios con código dependen de cambios que, según `CAMBIOS_BACK.md`, no estaban publicados en producción.
**Archivos:** `pages/promociones`, `promociones.service.ts`.

---

## 25. Monitoreo

**Ruta:** `/monitoreo` · **Para qué sirve:** ver todas las salas en el mapa y vigilar sus licencias.

**Cómo funciona**
1. Carga las salas reales y las ubica con sus coordenadas.
2. Se buscan por sala, cliente o ciudad, y se filtran por licencia.
3. Al elegir una, el mapa viaja a ella y muestra su ficha. **Cómo Llegar** abre la ruta.

**Licencia:** *Vigente* (más de 30 días), *Por Vencer* (30 o menos), *Vencida* y *Sin Licencia* (sin fecha). Las salas sin coordenadas aparecen como *Sin Ubicación*.

**Depende de:** la ubicación y la fecha de vencimiento capturadas en **Salas**.
**Archivos:** `pages/monitoreo`, `salas.service.ts`.

---

## 26. Lealtad

Está en el menú (`/lealtad`), pero **todavía no existe la pantalla**. Está pendiente el canje de puntos.

---

## 27. Perfil

**Ruta:** `/contacts/profile` · **Para qué sirve:** los datos de la propia cuenta y su seguridad.

- **Información personal y actividad:** solo lectura.
- **Nivel de seguridad:** 50 por la contraseña, 40 por tener segundo factor y 10 por tener más de 2 códigos de respaldo.
- **Cambiar contraseña:** actual, nueva y confirmación. Mínimo 6 caracteres con letra, número y símbolo.
- **Segundo factor:** activarlo, **regenerar códigos** (los anteriores dejan de servir) o desactivarlo si el rol no lo exige.

**Límite actual:** la foto es fija; no se puede cambiar aquí.
**Archivos:** `pages/contacts/profile`, `segundo-factor.service.ts`.

---

## 28. Lo que existe en código pero no se puede usar

Sirve para no asumir que algo "ya está" y para saber de dónde partir si se pide.

| Qué | Dónde | Qué le falta |
|---|---|---|
| Abrir turno y cerrar mi turno | Ap. Turnos y POS | Botón |
| Descargar y consultar saldo | POS | Botón (sí funcionan en Monederos) |
| Cargar efectivo | Monederos | Botón (se hace en el POS) |
| Consultar saldo de caja y filtros avanzados | Ap. Turnos | Botón |
| Filtros y buscar por identificación | Afiliados | Botón |
| Pantalla individual de abrir turno y agregar bóveda | `/turnos/abrir-turno`, `/tesoreria/agregar-tesoreria` | Enlace |
| Cajero | `/cajero` | Fuera del menú, con datos de ejemplo |
| Lealtad | `/lealtad` | La pantalla |
| Retirar ganancia de bóveda | `tesoreria.service.ts` | Pantalla |
| Reglas de rol sin aplicar | `verBitacora`, `cargarMonedero`, `gestionarMonedero`, `retirarTesoreria`, `otorgarBonoVentanilla`, `gestionarBonosAvanzado`, `canjearPuntos` | Validarlas en su pantalla |

---

## Cómo se mantiene este documento

**Regla:** un cambio no está terminado hasta que se refleja aquí, **en la misma entrega**.

1. Se corrige la sección del módulo para que describa **cómo funciona ahora**. No se deja la explicación vieja.
2. Si cambió quién puede hacerlo, se actualiza la tabla de la sección 3.
3. Si algo de la sección 28 ya se puede usar, se quita de ahí.
4. Se agrega un renglón **arriba** en el Registro de cambios.
5. Si cambió un endpoint, regla o estilo, también `contrato.md`; si cambió la construcción, campos o columnas, también `contexto.md`.

**Módulo nuevo** — copiar esta plantilla en el lugar que le toca según el menú:

```md
## N. Nombre Del Módulo

**Ruta:** `/ruta` · **Para qué sirve:** una frase.

**Cómo funciona**
1. Paso a paso, desde lo que hace el usuario.

**Quién puede:** roles, o "no se valida en el front".
**Se conecta con:** módulos relacionados.
**Límite actual:** lo que aún no hace.
**Archivos:** carpeta y servicios.
```

---

## Registro de cambios

Lo más reciente arriba. **Qué cambió** se escribe desde el punto de vista del usuario.

| Fecha | Módulo | Qué cambió | Sección |
|---|---|---|---|
| 2026-12-16 | Instalación | La licencia de DevExtreme y la clave de Google Maps se leen de `src/environments/.env`. La carpeta `src/environments` se entrega aparte y no se sube a git | — |
| 2026-12-16 | Documentación | Se creó este documento y se actualizaron `contexto.md` y `contrato.md` contra el código de `main` | Todas |
| 2026-12-11 | Usuarios | Solo formato interno del listado; funciona igual (`cc658bd`) | 11 |
| 2026-12-04 | General | Actualización amplia de pantallas e imagen; Monitoreo con las salas reales; Promociones con edición, otorgamiento y seguimiento de bonos; Tablero de Sala renovado (`935d46a`) | 21, 24, 25 |
| 2026-11-22 | General | Vistas y validaciones (`5729ec8`, `a5917cd`) | 2 |
| 2026-11-16 | General | Rediseño visual y adaptación a la nueva API: segundo factor, PIN, monedero digital, Tablero de Sala, cierre forzado y protección contra envíos dobles (`cc669a9`) | 2, 4, 18 a 23 |

El detalle de lo implementado de la especificación está en `CAMBIOS_ESPECIFICACION_FRONT.md`, y los cambios de la API en `CAMBIOS_BACK.md`.
