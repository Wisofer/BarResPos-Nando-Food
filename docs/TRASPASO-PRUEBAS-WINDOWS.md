# BarResPos Nando Food en Windows

## Mensaje para la conversación nueva

> Lee este documento completo y ejecuta la validación de BarResPos en Windows. Comprueba que tienes los cambios de los dos repositorios, compila el instalador, instala y prueba tú mismo en una VM o con un usuario de Windows de pruebas. Usa una base nueva o una copia consistente autorizada. Preserva la instalación y la base del cliente. Reporta qué pasó, qué falló y qué quedó pendiente con evidencia. Si falta el instalador anterior o la tablet física, continúa con las pruebas que puedas realizar.

## Código que debe llegar a Windows

El frontend React se empaqueta con Electron. El backend ASP.NET Core .NET 9 corre localmente y guarda la base SQLite en `%APPDATA%\BarRestPOS\barrestpos.db`, bajo el perfil del usuario de Windows que ejecuta el programa.

| Repositorio | Rama y base en Linux | Parche del paquete |
|---|---|---|
| `BartResPos-Nando-Food` | `refactor/fase-1-limpieza`, `f588dc7` | `frontend.patch` |
| `BarRestPOS-Nando-Food-Backend` | `main`, `067d363` | `backend.patch` |

La tabla identifica las bases sobre las que se generó el ZIP de traspaso. Para probar desde GitHub, usa `main` de ambos repositorios y confirma que el frontend incluye `LoginDiagnostics.jsx` y que el backend valida la mesa de la orden en `PosApiController.cs`. Usa los parches del ZIP solo si trabajas desde las bases indicadas y todavía faltan los cambios. En cada repositorio revisa `git status --short` y `git rev-parse --short HEAD`. Usa un checkout de pruebas limpio. Aplica cada parche desde la raíz de su propio repositorio con `git apply --check <ruta-del-parche>` y luego `git apply <ruta-del-parche>`. Si los cambios ya están presentes, compruébalo con `git apply --reverse --check <ruta-del-parche>`. Si divergen, revisa los diffs antes de integrar.

## Aislamiento y compilación

1. Trabaja en una VM con instantánea o bajo un perfil de Windows de pruebas. Ejecuta las dos versiones con ese mismo perfil para que consulten la misma base. Si usas una copia del cliente, obtén un respaldo consistente mediante SQLite o con el backend completamente detenido. La base usa WAL y copiar solo el archivo principal mientras está abierto puede omitir datos. Guarda una copia intacta para repetir la prueba.
2. Confirma que tienes Node.js 20 o superior y el SDK .NET 9. Desde el frontend ejecuta `npm ci` y luego `npm run build:windows`. El script compila el backend, copia la web compilada a su `wwwroot` y empaqueta con Electron Builder. El instalador esperado es `release\BarResPos-Setup-1.0.0.exe`.
3. Verifica el nombre de la carpeta hermana. El script y `build.extraResources` esperan `..\BarResPos-Nando-Food-Backend`, mientras que el checkout de Linux se llama `BarRestPOS-Nando-Food-Backend`. En el checkout de pruebas puedes usar el nombre que espera el script. Comprueba que Electron empaqueta el backend recién compilado y que el paquete no incluye bases de trabajo, registros, respaldos ni configuraciones con secretos del cliente.
4. Para comprobar una actualización, instala primero el último instalador distribuido al cliente en el perfil aislado. Registra el nombre y hash de cada instalador para distinguirlos incluso si muestran la misma versión. Prepara ventas, pedidos, inventario y usuarios de prueba. Cierra el programa, conserva un respaldo consistente y aplica el nuevo instalador encima. Si no tienes el instalador anterior, prueba la instalación limpia y registra la actualización como pendiente.
5. Tras actualizar, verifica la ruta activa, el historial de migraciones y que se conservan los datos, los usuarios, los importes históricos y la configuración. El backend usa `Database.Migrate()` para aplicar solo migraciones pendientes. Los cambios de este paquete no agregan migraciones. El respaldo de arranque existente se ejecuta después de migrar y copia el archivo principal, por lo que el respaldo independiente del paso 1 sigue siendo necesario para la prueba.

## Escenarios de aceptación

| Escenario | Acción y resultado esperado |
|---|---|
| Login y soporte | Mide arranque en frío y en caliente. Prueba credenciales correctas e incorrectas, servidor detenido o aún iniciando y regreso de la conexión. Desde el login de Electron exporta Diagnóstico y comprueba que contiene versión, estado del proceso y duración y resultado de intentos de la sesión actual. Verifica que el JSON excluye contraseñas, tokens, teléfonos y datos del pedido. |
| Tablet y red local | Con el servidor en Windows, abre la interfaz en la tablet usando la IP local del equipo y el puerto 5000. Mide abrir una mesa, confirmar un agregado y ver el cambio desde otro equipo. Registra varias repeticiones, idealmente también con Cocina visible. Corta la conexión de la tablet, restáurala y verifica que actualiza sin recargar toda la app. Si usas emulación, registra esa limitación. |
| Mesa y orden desalineadas | Crea órdenes en dos mesas y, en la base aislada, envía a la API el ID de la orden A con la mesa B. Espera HTTP 409 y verifica que no cambien las líneas. Prueba dos agregados simultáneos iniciales a una misma mesa y confirma que terminen en la misma orden con las cantidades correctas. |
| Agregado con confirmación perdida | Simula que el servidor guarda y la tablet pierde solo la respuesta. La app debe indicar que el resultado está sin confirmar y pedir reabrir la mesa para verificar. La deduplicación automática de estos agregados sigue pendiente. |
| Carrito anterior y separación | Desde dos sesiones edita una orden en paralelo. En una agrega una línea mientras la otra altera cantidad o nota desde el carrito anterior. Comprueba si desaparece la línea nueva. Repite una separación parcial tras simular pérdida de la confirmación. Son hallazgos de código pendientes de reproducir, no correcciones incluidas. |
| Cobros y cierre | En una sesión inicia el cierre y en otra cobra la última orden. Prueba también dos cobros simultáneos de la misma orden y un reintento con la misma clave tras perder la respuesta. Verifica un solo pago por orden, el comprobante original en el reintento, incluso con caja cerrada, y que el total del cierre coincida con su detalle. |
| Cuadre y conservación | Prueba efectivo con vuelto, dólares, tarjeta, transferencia, descuento y pago mixto según los métodos disponibles. Reconstruye el efectivo esperado con el fondo inicial y contrástalo con el conteo y el detalle. Las diferencias históricas del cliente requieren el turno, su detalle y los comprobantes correspondientes. |

## Evidencia y límites

En Linux compilaron frontend, Electron y backend. Las pruebas de API en SQLite temporal cubrieron el cruce de mesa, las altas concurrentes, los cobros simultáneos, el cierre y la recuperación de comprobantes. La auditoría también detectó que la ruta genérica de estado permite marcar una orden como pagada sin crear un registro de pago. Si la investigas, usa exclusivamente el entorno aislado y verifica qué flujos llaman esa ruta antes de cambiarla.

Devuelve la versión de Windows, el hash del instalador, comandos, resultados por escenario, tiempos observados y cualquier error con pasos de reproducción. Para una actualización, adjunta los recuentos y totales antes y después sin exponer datos de personas. Conserva el informe de diagnóstico y las evidencias en la máquina de pruebas. Mantén la compilación y la validación separadas de la distribución al cliente.
