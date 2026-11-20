# V23 AC02 — Publicaciones en la sección Posts

Implementada y verificada en local.

Nueva variante de tarjeta exclusiva de Activity del perfil: solo Like y Comment; se retiran Repost, Share, menú de opciones y chips heredados ausentes de actPostCard. Texto completo y multilínea, sin control ...more adicional; recomptes explícitos también con cero. Visitante no autenticado ve controles deshabilitados; autoría y permisos vienen de datos reales. Adjuntos guardados conservan el visor compartido. Home y la ruta privada antigua conservan su contrato.

Carga automática por páginas con deduplicación tanto frente a páginas previas como dentro de una respuesta. Resultado de un error conserva lo cargado y permite reintento. Un cambio de snapshot inicial actualiza las tarjetas después del refresco para no retener contadores/contenido anteriores.

Tres pruebas nuevas cubren controles exactos/visitante, texto/recuentos/contratos existentes y deduplicación; siete pruebas anteriores de acciones de feed siguen pasando. TypeScript, lint, diff y build correctos. Suite SQL de actividad ya verifica autor, estado publicado, permisos y paginación 10/2.

Navegador aislado: Like 0→1 conservado al recargar; texto multilínea completo; primer error de página siguiente, reintento correcto y 11 tarjetas/11 identificadores pese a duplicados deliberados. Cero Repost/Share/options/...more. Aplicación real revisada en lectura: Posts muestra solo Like/Comment y los datos guardados del miembro, sin realizar interacciones sobre publicaciones reales.

[Posts reales](assets/v23-ac02-profile-posts.jpg), [prueba aislada](assets/v23-ac02-isolated-posts.jpg), [recuperación](assets/v23-ac02-isolated-paging-recovered.jpg).
