# V23 E11 — Presentación móvil del detalle de Events

Verificada en navegador real, sin añadir acciones nuevas. Hasta 860px contenido y panel en una columna; desde 861px información y panel de 320px. Portada/título legibles, texto y temas se ajustan, botones Register/Join 48px y Save/Share 44px. No se añade barra fija de acciones porque la referencia de Events no la tiene. Se conserva la navegación inferior de la aplicación.

Mediciones reales verificadas en una pestaña de revisión seleccionada: anchos 320/390/760/761/860/861/960/961/1440 y documentWidth coincide en todos; columnas únicas 286/356/726/727/826px, después 507+320, 606+320, 607+320 y 806+320. Una ronda inicial mantuvo la misma anchura porque el control de tamaño actuaba en otra pestaña: se descarta y se repite comprobando innerWidth tras cada cambio.

Eventos presencial y virtual comprobados, ubicación Online y etiqueta Join event correctas (inscripción pendiente E07). A 320px el modal real Send event to contact mide x16–304, y285–559; fondo bloqueado, Cancel devuelve el foco a Share event. No se envía nada. El formulario de compartir al feed móvil ya se verificó con datos aislados en E09, sin habilitar su flag remoto.

Evidencias assets/v23-e11-mobile-event-detail.jpg y assets/v23-e11-mobile-contacts-320.jpg. Tamaño temporal restaurado. Las dependencias funcionales E06/E07/E09 siguen registradas, sin declarar completado el detalle integral.
