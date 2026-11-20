# V21 P02 Roles competencias y estado profesional

Fecha: 4 de octubre de 2026. Implementación y revisión local completadas. Migración y activación en Supabase pendientes. Sin despliegue ni cambios en datos compartidos.

P02 separa roles profesionales de posiciones de soldadura y permite declarar habilidades y certificaciones de forma independiente. Se mantiene la compatibilidad con los datos existentes; la pantalla completa de Role & Skills se activa mediante una configuración del servidor después de aplicar la migración.

## Modelo y comportamiento

El catálogo compartido `src/lib/constants/profile-skills.ts` define los diez roles de v21 y cinco categorías: tipo de soldador, posiciones, materiales, inspección y procesos. Sus etiquetas son opciones de producto; no acreditan cualificaciones ni equivalencias entre normas. Los códigos de posición incluyen contexto para distinguir entradas que comparten PA o PC. Los valores existentes TIG, MIG/MAG y SMAW mantienen su identidad para los filtros por coincidencia exacta.

La migración `0017_professional_roles_skills.sql` añade `professional_roles` y `skill_declarations` a `professional_profiles`. No convierte ni modifica posiciones antiguas, procesos, materiales o certificaciones. Cada declaración contiene categoría, valor, habilidad y certificación declarada; no admite un campo de verificación.

- Los roles admiten selección múltiple. Las categorías relacionadas se abren, y cambiar de rol conserva los valores seleccionados, incluso los de categorías que ya no correspondan al rol.
- Los valores antiguos fuera del catálogo se mantienen con su texto exacto y se identifican en la vista pública como Saved custom value. No se interpreta «Senior Welding Engineer» en el antiguo campo positions como un rol nuevo.
- Una habilidad no implica una certificación y una certificación no activa por sí sola la habilidad. Las certificaciones anteriores siguen en su campo independiente; no se atribuyen automáticamente a cada elemento.
- La vista pública muestra declaraciones de solo lectura y recuerda que Weldoo no las ha verificado. Edit Role and Skills pertenece únicamente al propietario.
- Se conservan los tres estados existentes. `open_to_opportunities` se presenta como Open to work en edición, perfil y tarjetas de Network; no se añade Hiring al profesional ni se cambia el enum.
- Procesos, materiales y posiciones declarados como habilidades se reflejan en sus arrays existentes. Esto conserva los consumidores y filtros actuales. Los filtros nuevos por rol, tipo de soldador o inspección pertenecen a Network/Jobs/Academy posteriores; esta unidad no añade esos filtros.

Sin la activación, la aplicación no consulta columnas nuevas ni llama al nuevo RPC. El editor existente permite seleccionar procesos, materiales y posiciones del catálogo, conservando valores personalizados. El endpoint acepta tanto las listas anteriores separadas por comas como arrays JSON, que preservan comas dentro de un valor, también en posiciones.

## Guardado y permisos

Con los campos nuevos activados, el endpoint valida el catálogo de roles, declaraciones únicas, tipos booleanos, ausencia de verificación, hasta 24 elementos por categoría y valores de hasta 500 caracteres. El alta de un valor personalizado en pantalla admite hasta 120 caracteres; se pueden conservar valores guardados más largos dentro del límite del servidor. No se recortan listas en silencio.

El RPC `save_professional_profile_v21` guarda perfil base y datos profesionales en una sola transacción. Obtiene el propietario de `auth.uid()`, exige perfil profesional activo y utiliza permisos de invocador con las políticas RLS existentes. Una validación fallida revierte también el cambio del perfil base. Un formulario antiguo abierto antes de activar la configuración recibe 409 y debe recargarse, evitando sobrescribir las declaraciones nuevas.

## Pruebas realizadas

Se usó PostgreSQL temporal mediante PGlite, con los esquemas y políticas reales de las migraciones 0001 y 0002, la nueva migración 0017 y una función auth.uid de prueba. No se conectó esa base de pruebas a Supabase.

| Comprobación | Resultado |
|---|---|
| Migración aditiva | Las posiciones y certificaciones antiguas permanecen; roles y declaraciones empiezan vacíos. |
| Persistencia y propietario | Guardado/lectura de roles y declaraciones, IDs enviados por el cliente ignorados, perfil ajeno sin cambios. |
| Permisos SQL | Anónimo, identidad ausente, empresa y profesional desactivado rechazados. RLS impide actualizar el perfil de otro propietario. Lectura pública mantiene la política existente de perfiles activos. |
| Validación y atomicidad | Duplicados, exceso por categoría, rol desconocido, booleanos inválidos y falsa verificación rechazados. El cambio del nombre base se revierte al fallar la segunda escritura. Selecciones explícitamente vacías se guardan. |
| Endpoint real con cliente aislado | 401/403/400 sin escrituras, configuración desactivada y editor obsoleto con 409, carga enviada al RPC y respuesta de fallo verificadas. |
| Recorrido de formulario | Seleccionar Welder e Inspector abre categorías; retirar Inspector conserva su certificación de UT. Fallo 503 conserva selecciones; reintento guarda mediante el endpoint, esquema y RPC reales en PostgreSQL temporal. Recarga del editor y vista pública recuperan los valores, incluido un proceso personalizado con coma. |
| Vistas públicas | Ocho casos: propietario, conexión aceptada, otro usuario y visitante, en 1440 y 390 px. Edición solo propia, Message solo conectado, Connect para otro usuario, sin casillas editables ni desbordamiento. |
| Casos largos | Los diez roles y un valor de 500 caracteres comprobados a 390, 768 y 1440 px, sin elementos fuera del ancho disponible. |
| Compatibilidad con Demo User real | Compilación final local, configuración desactivada: perfil y edición cargan sin columnas nuevas; TIG, MIG/MAG, WPS/PQR, materiales y Senior Welding Engineer aparecen seleccionados con sus valores exactos. Móvil sin desbordamiento ni errores de consola. Solo lectura, sin guardar. |

Las rutas de revisión reutilizaron el cuerpo de la página pública y los componentes reales; únicamente los proveedores de identidad/lectura fueron sustituidos. El proxy interceptó todas las escrituras de API. Para el guardado profesional ejecutó el endpoint real contra PostgreSQL temporal; el resto de escrituras quedó bloqueado. No se subieron archivos ni se enviaron mensajes o solicitudes de conexión.

Pruebas reproducibles:

```sh
node scripts/test-v21-profile-skills.cjs
PGLITE_PACKAGE_PATH=/ruta/al/paquete/pglite node scripts/test-v21-profile-skills-sql.cjs
```

El segundo script crea exclusivamente una base temporal; PGlite no se añadió a las dependencias de la aplicación.

Comprobaciones finales: `npm run lint`, `npm run build`, ambas pruebas reproducibles y `git diff --check` correctos. También se repitieron los handlers existentes de guardado de profesional, empresa y centro con dependencias aisladas, conservando rechazo 401/403 y sus URLs públicas. El build final no contiene rutas de revisión. Se retiró el montaje temporal, se cerraron las pestañas creadas, se restauró el tamaño del navegador y se detuvieron los servidores.

## Activación y seguimiento

1. Aplicar las migraciones existentes y 0017 en el entorno de destino y comprobar sesiones, RLS y guardado/recarga con cuentas de prueba.
2. Activar la variable privada de servidor `WELDOO_PROFILE_SKILLS_V21_ENABLED=true`. Mantenerla ausente o false en bases sin la migración.
3. Comprobar perfil propio/ajeno, valores antiguos y consumo de procesos/materiales en filtros. No eliminar las columnas nuevas al desactivar la interfaz: contienen datos declarados.

La configuración no se cambió en `.env.local` ni en un servicio remoto. Quedan pendientes autenticación Supabase real, activación remota y teléfono físico. Empresa/centro y tipos de negocio se abordan en P03; pestañas personales, en P04. Los límites pendientes de H08/P01 continúan vigentes.

## Evidencia visual

Las capturas usan modo producción servido únicamente en local; no corresponden a un despliegue. Role & Skills utiliza los datos aislados guardados en PostgreSQL temporal.

- [Role and Skills en escritorio con datos guardados localmente](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p02-skills-desktop-final.png).
- [Role and Skills en móvil con datos locales](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p02-skills-mobile.png).
- [Editor móvil tras recuperar el guardado](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p02-editor-mobile.png).
- [Editor compatible con valores actuales de Demo User](/Users/jaumeesteban/.codex/visualizations/2026/10/04/01a1072d-3c58-76f3-ba02-0918c88fde86/weldoo-v21-p02-compatible-editor-mobile-final.png).

Siguiente unidad: **V21 P03 Empresa y centro situación y tipos de negocio**, según el [plan v21](weldoo-v21-implementation-plan-es.md).
