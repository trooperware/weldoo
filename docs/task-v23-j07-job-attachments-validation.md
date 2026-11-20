# V23 J07 — Adjuntos y descargas del detalle de Jobs

Soporte implementado y probado de forma aislada el 24/10/2026. **Aceptación de carga → descarga pendiente de J11.**

Bloque Additional info en panel y URL directa: nombre, tamaño y descarga del documento real. La ruta comprueba primero el acceso a la oferta y al adjunto, y obtiene un enlace de descarga privado de 60 segundos. Sin datos, el bloque no aparece. No se fabrican ficheros a partir de los nombres del prototipo.

Migración 0049 preparada y ensayada solo en la copia restaurada: metadata JSON por oferta, validación de propietario/ruta/tipo/tamaño/IDs únicos, bucket privado job-attachments, máximo 10 MB, formatos PDF/DOC/DOCX/TXT. Acceso público a documentos vinculados a ofertas publicadas; borradores solo su propietario. Los objetos vinculados no se borran antes de retirar su referencia. Activación WELDOO_JOB_ATTACHMENTS_V23_ENABLED, todavía desactivada y sin migración remota aplicada; conectar con J11.

Pruebas PostgreSQL/RLS y handler real de descarga con almacenamiento simulado pero decisión de permisos SQL real: publicada, borrador, propietario/tercero, ID inexistente, formatos, límite, ruta ajena, duplicados y flag desactivado. Render del componente real con fixture verificado: Additional info, nombre, tamaño y ruta. DDL ensayado también sobre la copia completa restaurada. ESLint/TypeScript correctos.

No se han cargado archivos ni creado adjuntos ficticios en producción. La validación visual con un archivo subido desde el formulario se hará en J11; hasta entonces esta tarea no se presenta como aceptación integral completada.
