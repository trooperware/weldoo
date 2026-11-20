# V23 E16 — Ponentes, fotografías y edición de sus datos

Implementado: añadir, editar y eliminar ponentes, nombre/cargo, iniciales, foco al añadir, botón Photo/avatar circular de 48 px y carga de fotografía privada. La definición final addEvSpeaker del prototipo (línea 7895) añade fotos y sustituye la definición anterior sin foto.

Nueva migración 0045, bucket privado event-speaker-photos, validación estricta de ruta y propiedad del creador, activos inmutables, lectura pública solo al estar asociados a un evento publicado y protección de activos enlazados. Rutas reales de carga/lectura, normalización Sharp y validación en creación/edición. El formulario bloquea el guardado durante la carga o tras error, permitiendo reintentar o conservar la foto anterior. La foto se presenta en el detalle.

Pruebas: test-v23-event-speaker-photos-sql.cjs pasa con PostgreSQL/RLS y rutas reales (roles, sesión, archivos inválidos, límites, conversión WebP sin EXIF, propiedad, borrador/publicación/archivo, edición y eliminación). Regresión de agenda E15 y compilación de producción correctas. Navegador: añadir, foco, editar nombre/cargo, iniciales MV, eliminar y renumerar; sin desbordamiento a 320 px. Evidencia assets/v23-e16-speakers-mobile.png.

Pendiente: activar 0045 y WELDOO_EVENT_SPEAKER_PHOTOS_V23_ENABLED en entorno compartido. El selector nativo de archivo no se repitió por los bloqueos prolongados de E14; la carga completa se verificó mediante la ruta real en pruebas locales, no mediante ese selector. Validación visual de selección y sustitución de foto pendiente. No se han aplicado cambios remotos.
