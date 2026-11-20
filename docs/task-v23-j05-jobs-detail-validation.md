# V23 J05 — Detalle de Jobs y retirada visual de What we offer y Benefits

Implementado y comprobado en desarrollo el 24/10/2026, tanto en el panel del listado como en la URL directa.

Retirados Benefits, Share job y Open job page de la presentación; no se borran beneficios almacenados. Metadatos simplificados a Posted, modalidad, contrato, salario y área cuando consta. Roles explícitos bajo About the role. Responsabilidades existentes se presentan como What you will do. Requisitos técnicos en tablas Item / Skills / Certification con etiquetas v23: solo filas que el empleador haya registrado como requisitos, nunca se generan catálogos completos a partir del rol como hace la demo. El indicador Skills representa un requisito de la oferta, no una cualificación del candidato. Certificados exigidos se mantienen por separado; no se atribuyen a filas técnicas sin una asociación explícita.

Verificación en navegador: Benefits y los dos controles adicionales ausentes; oferta TIG con dos tablas y certificación EN ISO 9606-1; ruta directa conserva un único Apply now. ESLint, TypeScript y pruebas de presentación/URLs correctos. Evidencia ../../.tmp/v23-jobs-review/j05-detail.png.

Datos heredados: algunas ofertas de diseño guardan Figma/UX Research en campos de soldadura. Se conserva su contenido, sin reinterpretarlo ni fabricar requisitos. La demo además marca todas las habilidades según el rol; la aplicación no puede tratar eso como un requisito real del empleador. Adjuntos J07 y acciones móviles J08 siguen pendientes.
