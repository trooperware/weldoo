# V23 E19 — Pestaña Events del perfil con Created, Saved y Attending

Presentación ajustada: Created/Saved/Attending, miniatura privada de portada cuando está activada, título de borrador abre el modal E17 y lápiz para editar. Retirados enlaces adicionales Manage courses and events y Review interests. Se conserva el modelo histórico de intereses en datos, sin presentarlos como asistentes.

Attending permanece explícitamente no disponible: E07 carece de inscripción real. Company ve Created y la creación desactivada con explicación, hasta ampliar el modelo de organizadores; Professional no muestra Created. No se muestran contadores ficticios de asistencia.

Pruebas: test-v21-events-integrated-sql.cjs pasa para Professional/Company/School con recuentos exactos, privacidad, paginación, retirada de guardados y continuidad. Aserciones de presentación actualizadas para Attending pendiente, sin retirar la cobertura histórica de intereses. Compilación correcta. Navegador aislado a 320 px sin desbordamiento, título de borrador abre Edit event. Evidencia assets/v23-e19-profile-events-mobile.png.

Pendiente: inscripción/Attending, creación Company y activaciones de portadas. Pantalla parcial.
