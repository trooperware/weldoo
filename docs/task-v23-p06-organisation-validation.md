# V23 P06 — Datos de organización y Type of business en About

Parcial. Se incorpora Type of business al bloque About con valores guardados y etiquetas exactas Manufacturer / Producer, Distributor / Wholesaler y Service Provider, además de los badges de cabecera. Se retiran de ese bloque Contact/mailto y Training types, ausentes en la referencia, y Website se presenta como texto como en el prototipo; no se borra ningún dato ni se cambia su contrato de guardado.

La revisión distingue Edit profile de cabecera y Edit organisation details de About (nombre, sector, ubicación, website y About). La implementación sigue usando el formulario completo; queda pendiente el modal específico. También faltan Sector de School, Public URL por slug, Company type, Founded y Tagline en el modelo actual; no se derivan ni se rellenan con datos de demo. El rollout de organización continúa apagado, aunque la lectura de esquema confirma que business_types/current_status existen.

Navegador aislado con componentes reales: las tres casillas admiten selección simultánea y los valores se muestran sin acciones añadidas. Suite real de organización en PostgreSQL temporal: selección vacía, duplicados, rol/propietario, persistencia y limpieza explícita, IDs estables, rollback y límites pasan. Pasan 120 casos de páginas, lint, TypeScript y build. No se cambian perfiles de organizaciones reales.

![Selección múltiple simulada](assets/v23-p06/isolated-business-types.jpg)
