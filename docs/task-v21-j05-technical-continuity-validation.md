> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J05 — Requisitos técnicos y continuidad de Jobs

Implementada en local; aceptación del usuario pendiente.

El detalle lateral y la página completa comparten los grupos explícitos Welding processes, Materials, Skills, Tools y Required certifications. Se muestran solo los grupos con contenido, con etiquetas que ajustan líneas. Tener skills ya no oculta procesos/materiales. Las tarjetas combinan las categorías sin duplicados; no se infieren certificaciones ni equivalencias entre categorías. Roles, posiciones e inspección requieren campos propios y se mantienen pendientes para la siguiente ampliación técnica.

My Jobs conserva el enlace público de una oferta publicada y añade Manage job al elemento exacto; borradores abren su editor. El gestor valida el UUID contra las ofertas de la empresa autenticada, muestra aviso genérico para elemento inexistente/ajeno y conserva selección en URL/recarga. El retorno admite únicamente la ruta del perfil propio con tab=jobs y páginas acotadas; descarta otros parámetros. No amplía permisos ni cambia datos compartidos.

Pruebas: test-v21-job-detail.cjs (grupos independientes, deduplicación, ausencia de certificaciones inferidas, UUID, retorno externo/ajeno y páginas), test-v21-profile-tabs.cjs con SQL/RLS, lint sin avisos y build correctos. Navegador: My Jobs → Manage job de la muestra TIG/Steel/Assembly → recarga del mismo editor → Back to My Jobs; detalle a 390 px sin desbordamiento. Capturas weldoo-v21-j05-technical-desktop.jpg y mobile.jpg en la carpeta de evidencias. Prototipo contrastado en fuente; no se afirma equivalencia completa de filtros avanzados.

Siguiente J06: acotar y paginar gestor y candidaturas, manteniendo editor exacto fuera de la página actual. No hay migración nueva en J05.
