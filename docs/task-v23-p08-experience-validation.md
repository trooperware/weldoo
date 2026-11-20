# V23 P08 — Edición y presentación de Experience

Implementada en local; pendiente activar migración 0040 y WELDOO_PROFILE_EXPERIENCE_V23_ENABLED.

Referencia inspeccionada en navegador: lista de entradas con Role, Company (autocompleción y texto manual), Period libre y Description; retirar con ×, + Add experience, Cancel y Save changes. Solo propietario profesional edita; visitante lee datos guardados. Sin entradas de demostración ni controles nuevos.

Persistencia nueva por bloque: array JSON ordenado, RPC restringida al profesional activo autenticado, comprobación de formato/tamaño en HTTP y SQL incluso para escrituras directas. Conserva disponibilidad, roles, certificaciones y demás datos. La búsqueda de nombres usa RLS, dos consultas acotadas y patrones escapados. El rollout apagado no selecciona la columna nueva.

Pruebas: dos casos HTTP/schema, PostgreSQL aislado real (orden, saltos de línea, rechazo de formatos, permisos, retirada de todas las entradas y conservación de otros campos), lint dirigido, TypeScript y build correctos. En navegador aislado: añadir, rellenar, retirar primera entrada, conservar segunda, desar, cancelar y fallo controlado conservando borrador; autocompleción con organización simulada seleccionada. [Captura](assets/v23-p08-isolated-experience-editor.jpg).
