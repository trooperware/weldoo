# V23 N01 — Composición y tarjetas del directorio Network

Presentación implementada y verificada en local; el empleador profesional comparte la dependencia P01 y los estados nuevos requieren su activación.

Comparada la referencia en navegador y buildNetwork: portada de 60px, avatar de 80px, estado Open to work/Hiring, nombre, rol, organización, contactos comunes y Connect/Connected. Retirados de las tarjetas los elementos que no aparecen: badge de tipo, ubicación, etiquetas de competencias, Message para conexiones aceptadas y View profile de relleno. Se mantiene la apertura del perfil por tarjeta, con rutas reales de entidad. Se retira el título/recuento visible extra del directorio. La barra lateral aparece desde 961px, coherente con la cuadrícula.

Los estados profesionales usan current_status cuando está habilitado, con fallback histórico de Open to work; none explícito no reaparece por availability. Company/School consultan su estado solo con la activación habilitada. Se incluye la organización real en sus tarjetas. El empleador de Professional no existe aún en el modelo y no se sustituye por ubicación o tipo de cuenta.

Pruebas existentes de directorio: 34 IDs únicos, páginas 12/12/10, URLs entidad/cuenta, exclusión propia, filtros y recuperación independientes correctos. TypeScript, lint y espacios correctos. Navegador aislado: tres roles, Open to work/Hiring, Connected y visitante/textos largos; sin envío de solicitudes. Evidencia assets/v23-n01-network-cards.jpg. Compilación/revisión de la pantalla conjunta en N08; acciones en N05 y contactos comunes en N06.
