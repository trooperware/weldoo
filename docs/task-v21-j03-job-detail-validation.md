> Validada por el usuario el 18-10-2026 al confirmar «Jobs validat». Las notas de aceptación pendiente del texto inferior describen el momento de la entrega.

# J03 — Detalle, compartir y retorno de Jobs

Implementada en local, revisión del usuario pendiente. Compartir oferta usa el diálogo de enlace reutilizable de Events: URL sin contexto, éxito tras copia real y alternativa manual si falla. Se retiran los botones sin función Share/More del detalle separado. Open job page conserva filtros/página en returnTo, validado/canonizado exclusivamente a `/jobs`; Back to jobs recupera la búsqueda. IDs inválidos no consultan UUIDs malformados.

Salario compartido entre tarjetas y ambos detalles: respeta ocultación y cero; recupera moneda malformada sin romper la página. Enlaces externos de candidatura admiten http/https sin credenciales, tanto al guardar como al mostrarlos; nueva pestaña con noopener/noreferrer. No cambia candidaturas ni crea envíos.

`test-v21-job-detail.cjs` correcto: retorno seguro, ceros/moneda/ocultación y URL del formulario. Lint/build correctos. Navegador: copia confirmada, enlace público exacto, detalle de 390 px sin desbordamiento y retorno a `q=45`. Capturas J03. La visualización comparte el componente con E15 y conserva su comportamiento. Sin deploy ni datos compartidos.
