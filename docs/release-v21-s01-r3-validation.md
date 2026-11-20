# Candidato responsive r3 — 20/10/2026

URL: https://weldoo-c88n4ui20-jaumeescu-s-projects3.vercel.app
Deployment: dpl_BiNgLUTGbgnW4iJ13UJcoyrfytYL — READY.

Archivo congelado r3 y todos los hashes de fuentes verificados antes de subir. Mismo proyecto existente, Production con --skip-domain y los diez flags de r2 conservados mediante overrides de build/runtime. Compilación y TypeScript correctos, 56 páginas generadas. Sin migraciones ni nuevas escrituras de prueba. Instalación conserva aviso de cinco vulnerabilidades altas en dependencias; la auditoría anterior de producción de r2 fue cero, no se ejecutó audit fix ni se considera esta compilación una auditoría nueva.

Inspección posterior confirma weldoo.vercel.app sigue en dpl_6m7J9Ns8qcwR89yuw1fuRk7sprfC del16/09/2026. No promovido.

Validación visual desplegada PENDIENTE: el navegador alcanza Private access y solicita contraseña compartida. Se solicita al usuario abrir acceso; no se desactiva protección ni se añaden retornos OAuth. Las medidas responsive locales constan en release-v21-responsive-review.md y no sustituyen esta comprobación desplegada. Las pruebas de roles/interacciones/archivo se realizaron en r2; los tres contenidos temporales están cerrados/archivados.

## Validación desplegada tras acceso del usuario

Detalle público European Welding Quality Forum 2026: medidas CSS efectivas320,360,600,768,860,861,1280px; clientWidth=scrollWidth en las siete. Hasta860px, imagen y título en filas separadas; desde861 composición escritorio. Navegador al120%: override físico dividido por1,2; se registran medidas DOM efectivas, no se confunden con las solicitadas. Evidencias v21-r3-detail-mobile.png, v21-r3-detail-tablet.png y v21-r3-detail-desktop.png. Viewport restaurado al finalizar.

Events móvil360: tarjetas sin rótulo SVG sobre fecha, filtros abren, Virtual seleccionable y calendario octubre muestra vacío coherente con fechas junio/julio. Network, Jobs y Academy revisados visualmente a360px: sin solapamientos observados en la primera pantalla. Listados7eventos,14ofertas,6cursos; contenidos temporales archivados no reaparecen. Consola consultada: cero errores devueltos. No nuevas escrituras.

Alcance: comprobación pública del cambio CSS y navegación, no auditoría de todos los formularios ni nueva prueba de cuentas autenticadas en r3. Pruebas funcionales de roles/candidatura/intereses realizadas en r2, que es la base exacta del código salvo los dos cambios visuales. No se republica el evento temporal para repetir la portada con texto: ese caso concreto tiene evidencia local previa y verificación de separación de filas desplegada. No se prueba OAuth en el host nuevo ni se modifica allowlist. Dominio público sin promover; pendiente aceptación del candidato y decisión de promoción.

## Promoción autorizada y comprobación de producción — 20/10/2026

Usuario: «Validado, adelante: pasa este candidato a producción en weldoo.vercel.app y comprueba que todo carga correctamente». Vercel promote completado; inspect del dominio devuelve dpl_BiNgLUTGbgnW4iJ13UJcoyrfytYL, URL de r3. Anterior para trazabilidad: dpl_6m7J9Ns8qcwR89yuw1fuRk7sprfC.

Navegador en https://weldoo.vercel.app confirma encabezado20/10/2026 17:10 y carga de Home/feed, Network, Events(7), Jobs(14), Academy(6), detalle público European Welding Quality Forum2026 con agenda/datos/acciones. A432px CSS detalle scrollWidth=innerWidth, título debajo de imagen (380,66>318,66), fila2; evidencia v21-production-responsive.png. Viewport restaurado. Activity y Settings como visitante redirigen a Sign in con retorno correcto. Consulta de consola sin errores devueltos. No se han repetido pruebas autenticadas de escritura tras promoción ni se presenta esto como prueba exhaustiva de toda la app. Sin nuevas migraciones/datos/commits/push ni cambios de autenticación.
