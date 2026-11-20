# V23 N04 — Filtro Type of business y exclusión con Role

Implementado en local; activación de organización y combinación con competencias de organizaciones pendientes.

Añadido Type of business después de Role con Manufacturer / Producer, Distributor / Wholesaler y Service Provider, usando los valores canónicos compartidos con About. Seleccionar Role deshabilita Business y viceversa; desmarcar o limpiar vuelve a habilitar. No se borra silenciosamente otra selección. URL con ambos grupos se rechaza; valores desconocidos también. Selección múltiple es OR. Consultas Company/School aplican overlaps a business_types antes de contar/paginar; Professional no coincide, y se excluye al propietario.

Columnas nuevas solo se solicitan con rollout de organización habilitado; apagado rechaza la selección sin ampliar resultados. Se completan las etiquetas exactas de los veinte procesos de la referencia conservando TIG/MIG/MAG/etc. como valores guardados.

Hallazgo adicional: los datos demo de Company/School contienen competencias técnicas; el modelo de organización actual no. No puede completarse la combinación Business + filtros técnicos. Se rechaza como no disponible en vez de devolver cero o coincidencias parciales. N03 conserva su lector técnico profesional existente; la paridad de resultados All con competencias de organizaciones queda pendiente del mismo modelo.

Verificaciones: prueba específica de filtros Business con Company/School/Professional, exclusión propia, OR, recuento, URL, valores inválidos y rollout pasa; siguen pasando las pruebas de seis grupos/1205 perfiles/directorio. TypeScript/lint correctos. Navegador aislado: Role bloquea Business, desmarcar desbloquea; Manufacturer bloquea Role y Apply cuenta 1. Evidencia assets/v23-n04-business-role-exclusion.jpg. Sin cambios de configuración ni base compartida.
