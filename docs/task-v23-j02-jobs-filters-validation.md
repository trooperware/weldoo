# V23 J02 — Búsqueda, filtros y requisitos técnicos de Jobs

Implementado en desarrollo el 24/10/2026. La interfaz nueva no se ha desplegado todavía.

Comparación directa con el prototipo abierto en navegador: Role, Location, Job type, Salary, Advanced filter y búsqueda. Añadido Freelance. El avanzado conserva únicamente los cinco grupos técnicos, sus etiquetas v23, Clear all filters y Apply con contador. Eliminados los campos Other/Add, Cancel, Work mode y la acción adicional Clear all del listado. Cerrar el avanzado aplica su selección como en la demo. Los valores almacenados no cambian al adaptar sus etiquetas.

Salary admite varios tramos simultáneos, con OR entre tramos y AND con las otras categorías. Se conservan el filtrado anual en EUR, los salarios ocultos y la paginación. La migración 0048 amplía la función existente sin cambiar datos ni permisos; ensayada en la copia restaurada y aplicada al proyecto compartido después de guardar su definición anterior. Evidencia en v23-j02-migration-record.json. Los clientes anteriores con un solo tramo siguen funcionando.

Verificación: pruebas PostgreSQL de salarios y requisitos técnicos; selección TIG + Freelance en navegador (una oferta); limpieza de requisitos manteniendo Freelance; dos tramos salariales conservados en URL y contador. ESLint y TypeScript. Los importes antiguos sin salary_period no se clasifican como anuales: pendiente completar ese dato mediante edición de la oferta, sin inferirlo.

Incidencia local: Turbopack entró en recargas continuas durante la comprobación. El servidor de desarrollo 3206 se reinició con Webpack y las mismas activaciones de producción; esta configuración de ejecución está en .tmp, sin modificar next.config.ts.

Cerca per teclat: Siemens retorna una oferta real i URL q=Siemens. Evidència: ../../.tmp/v23-jobs-review/j02-search.png.
