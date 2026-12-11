/**
 * Release notes shown to users in the "Novedades" modal.
 *
 * The first entry is the current app version. When you publish a release, add a
 * new entry at the top and keep `version` aligned with `package.json` and the
 * Android `versionName` (see RELEASING.md).
 */
export type ChangeKind = 'feature' | 'improvement' | 'fix'

export interface ChangelogEntry {
  kind: ChangeKind
  text: string
}

export interface ChangelogRelease {
  version: string
  title: string
  date?: string
  entries: ChangelogEntry[]
}

export const CHANGELOG: ChangelogRelease[] = [
  {
    version: '3.0.0',
    title: 'Aprende con un plan, no con menús',
    date: '2026-12-10',
    entries: [
      {
        kind: 'feature',
        text: 'Plan de hoy en el inicio: repasos vencidos, la habilidad más débil y la siguiente lección en una sola lista ordenada, con tiempo estimado y un toque para empezar por lo que más te conviene.',
      },
      {
        kind: 'feature',
        text: 'Preparación de entrevista: una puntuación honesta que combina las sesiones de la ruta de entrevistas, tu precisión real y la retención a largo plazo.',
      },
      {
        kind: 'improvement',
        text: 'Un solo lugar para repasar: el diccionario deja de duplicar las flashcards y enlaza al hub de práctica.',
      },
      {
        kind: 'improvement',
        text: 'Plan de estudio más simple: solo minutos y ejercicios diarios; las metas semanales y mensuales se recalculan en proporción.',
      },
      {
        kind: 'feature',
        text: 'Nuevo panel de progreso con radar de habilidades, retención a 24 h/72 h/7 d/21 d, actividad de 14 días, preparación de entrevista y certificados por nivel.',
      },
      {
        kind: 'feature',
        text: 'Práctica “Mis fallos” y “Entrevista”, un conmutador rápido con Cmd/Ctrl+K, plan del día con pasos que puedes marcar y consejos de pronunciación en los ejercicios de voz.',
      },
      {
        kind: 'feature',
        text: 'Al terminar los ejercicios puedes explicar la lección con tus palabras (escrito o dictado) y la app te dice qué ideas clave te faltó mencionar.',
      },
      {
        kind: 'feature',
        text: 'Simulacro de entrevista con tiempo límite por pregunta, rúbrica local (claridad, estructura, vocabulario y longitud) e informe con respuestas modelo.',
      },
      {
        kind: 'feature',
        text: 'Drill de standup diario: ensaya ayer/hoy/bloqueos en inglés con dictado por voz, checklist y feedback local de estructura y tiempos verbales.',
      },
      {
        kind: 'improvement',
        text: 'El test de nivel es adaptativo: pregunta alrededor de tu nivel estimado y para en cuanto hay confianza, manteniendo el resultado A1-C2.',
      },
      {
        kind: 'fix',
        text: 'Revisión del tema claro: todo el texto auxiliar y las etiquetas alcanzan contraste AA en las páginas nuevas.',
      },
      {
        kind: 'improvement',
        text: 'Fuera las prácticas extra y los micro-posts: el contenido que enseña son las sesiones, los videos y los recursos. La sesión muestra objetivos y pronunciación también en móvil y tiene acceso directo a los ejercicios.',
      },
      {
        kind: 'feature',
        text: 'Reconocimiento de voz local (Whisper) como respaldo: en Brave o navegadores sin servicio de voz puedes transcribir en el propio dispositivo tras una descarga única. La app detecta el caso y te lo ofrece al fallar el micrófono.',
      },
      {
        kind: 'improvement',
        text: 'Ajustes → Audio: elige el motor de reconocimiento (sistema o local), el modelo (rápido o preciso), consulta el estado de descarga y prueba el micrófono con un diagnóstico de capacidades.',
      },
      {
        kind: 'feature',
        text: 'Tu progreso recuerda la práctica oral: entrevistas (con palabras por minuto y muletillas), revisiones de standup y cobertura del explain-back, con panel propio en Progreso y sincronización entre dispositivos.',
      },
      {
        kind: 'improvement',
        text: 'El plan del día usa esa memoria: si llevas tres días sin practicar en voz alta te propone un simulacro de entrevista (si tu objetivo son entrevistas) o un standup, con prioridad sobre el refuerzo.',
      },
      {
        kind: 'feature',
        text: 'Certificado: el botón descarga un PDF que reproduce exactamente la hoja que ves (captura real en A4 apaisado, con el QR de verificación legible), en vez de abrir el diálogo de imprimir.',
      },
      {
        kind: 'improvement',
        text: 'Perfil y cuenta en una sola sección: tu identidad, objetivo, plan y el inicio de sesión/sincronización juntos. El test de nivel independiente se retiró; el diagnóstico sigue dentro de la matrícula.',
      },
    ],
  },
  {
    version: '2.1.0',
    title: 'Estudio de video y móvil más fino',
    date: '2026-12-10',
    entries: [
      {
        kind: 'improvement',
        text: 'VideoLab más limpio: cabecera de una línea con menú de opciones, una sola barra de transporte táctil y pestañas en móvil (Transcripción, Practicar, Frases, Comprensión) para no apilar actividades en un scroll eterno.',
      },
      {
        kind: 'improvement',
        text: 'Aprende por tu cuenta: estadísticas integradas en la cabecera y una sola fila de filtros (nivel, solo sin ver y orden).',
      },
      {
        kind: 'improvement',
        text: 'Móvil: controles con área táctil más cómoda (chips, interruptores, guardar frase, acciones del sidebar y del menú lateral).',
      },
      {
        kind: 'improvement',
        text: 'Verificación de certificados: mensajes de red claros con reintento y certificados guardados en el dispositivo listados y comprobables aunque el registro público no responda.',
      },
      {
        kind: 'fix',
        text: 'Actualización de la APK: estado de la comprobación dentro de Ajustes y salto de versión instalada → nueva con descarga directa.',
      },
    ],
  },
  {
    version: '2.0.0',
    title: 'Renovación: academia en negro',
    date: '2026-12-10',
    entries: [
      {
        kind: 'feature',
        text: 'Nuevo tema oscuro por defecto, más negro y con más contraste, y un logo renovado: burbuja de voz con prompt de terminal. El tema claro sigue disponible en Ajustes.',
      },
      {
        kind: 'feature',
        text: 'Navegación inferior en el móvil (Inicio, Práctica, Aprender, Frases, Ajustes) al estilo de una app de academia, oculta durante las lecciones.',
      },
      {
        kind: 'feature',
        text: 'Nueva portada de academia en la primera visita: en tres pasos te dice cómo funciona, te enseña la ruta A1-A2 / B1-B2 / C1-C2 con sus cifras y deja la matrícula guiada justo debajo.',
      },
      {
        kind: 'improvement',
        text: 'Dashboard reordenado: la siguiente sesión manda en la cabecera y, en escritorio, el progreso, las metas, los patrones y los accesos pasan a un rail lateral fijo en vez de apilarse al final de la página.',
      },
      {
        kind: 'improvement',
        text: 'Menos tarjetas y más ritmo: roadmap, lección, práctica, diccionario, slang, logros y ajustes comparten superficies planas con divisores; el diccionario y el slang cargan por páginas en vez de renderizar cientos de filas de golpe.',
      },
      {
        kind: 'improvement',
        text: 'Aprende por tu cuenta ahora son pestañas enlazables (videos, prácticas, posts, recursos) y los ajustes tienen un índice de secciones siempre a mano.',
      },
      {
        kind: 'improvement',
        text: 'Voz más rápida: se prefiere el audio ya descargado, el reconocedor se calienta antes del primer toque, se recuerda el permiso del micrófono y, si la voz del navegador depende de la red, el MP3 online se descarga en paralelo.',
      },
      {
        kind: 'fix',
        text: 'El service worker ya se instala en hosting estático (modo offline real) y guarda los MP3 de voz ya escuchados para repetirlos al instante o sin conexión.',
      },
      {
        kind: 'fix',
        text: 'El TTS nativo ya no puede silenciar la línea siguiente con un stop tardío, y la voz se corta al cambiar de página.',
      },
      {
        kind: 'fix',
        text: 'Seguridad: solo se aceptan descargas de actualización por HTTPS, se añaden cabeceras de protección en Vercel y se limitan los backups y lecciones importados.',
      },
    ],
  },
  {
    version: '1.4.0',
    title: 'Nivel C1-C2: maestría para developers',
    entries: [
      {
        kind: 'feature',
        text: 'Nuevo nivel C1-C2 con 12 sesiones en dos módulos: comunicación profesional avanzada (C1) y maestría y liderazgo técnico (C2), con debates de arquitectura, negociación, RFCs, postmortems y registro idiomático.',
      },
      {
        kind: 'feature',
        text: 'El test de nivel ya detecta C1 y C2 y recomienda la primera sesión del nivel correspondiente.',
      },
      {
        kind: 'feature',
        text: 'Certificado C1-C2 con el mismo diseño imprimible y verificación pública; se desbloquea al completar B1-B2 y todas sus sesiones.',
      },
      {
        kind: 'improvement',
        text: 'Nuevos logros de maestría y el progreso C1-C2 se tiene en cuenta en el nivel de inmersión de la interfaz.',
      },
      {
        kind: 'improvement',
        text: 'Búsqueda más ágil: filtros por tipo de contenido, sin importar tildes, atajo "/" para buscar y "Esc" para limpiar, y mejor acceso con lector de pantalla.',
      },
      {
        kind: 'fix',
        text: 'En las conversaciones, la línea que suena sigue resaltada el tiempo justo para que se vea aunque la voz termine al instante.',
      },
      {
        kind: 'improvement',
        text: 'Mejor accesibilidad: todos los campos y controles visibles tienen nombre para lectores de pantalla, incluidos los huecos de los ejercicios y el diccionario.',
      },
      {
        kind: 'fix',
        text: 'La muestra de pronunciación ya no se corta a los 2 segundos: se considera que suena en cuanto empieza, sin esperar a que termine la frase.',
      },
      {
        kind: 'fix',
        text: '«Probar voz» usa el motor elegido (Google, Piper, Kokoro si está listo) y, en Android, la voz nativa del dispositivo en vez de depender de la red.',
      },
      {
        kind: 'fix',
        text: 'La voz online cae a la voz del dispositivo (y al revés) si un motor falla, y una voz nativa bloqueada ya no deja la muestra cargando para siempre.',
      },
      {
        kind: 'fix',
        text: 'Micrófono en Android: se espera el resultado final de la frase y se toleran pausas más largas, en vez de decir «no te escuché» prematuramente.',
      },
      {
        kind: 'improvement',
        text: 'El ritmo (palabras/min) se mide solo mientras hablas, sin contar permisos ni arranque, y se oculta el medidor de nivel donde no puede funcionar.',
      },
      {
        kind: 'fix',
        text: 'El skeleton del inicio ya no tapa el footer mientras carga el dashboard.',
      },
      {
        kind: 'feature',
        text: 'Tres vídeos nuevos en Aprende: Docker, code review y stand-ups Agile, con transcripción real y resaltado palabra por palabra.',
      },
      {
        kind: 'improvement',
        text: 'Mejor sincronización: seguimiento de subtítulos más fino, pausa automática rearmada y repetición de línea con voz en modo sin conexión.',
      },
      {
        kind: 'improvement',
        text: 'Interfaz más limpia: se quitaron notas y explicaciones repetidas de práctica, diccionario, ajustes y recursos, y los consejos se agrupan en un panel desplegable.',
      },
      {
        kind: 'improvement',
        text: 'Los textos auxiliares ahora tienen un tamaño y contraste legibles también en móvil; tus notas y ejemplos dejan de ocultarse en pantallas pequeñas.',
      },
    ],
  },
  {
    version: '1.3.0',
    title: 'Certificados por nivel y un recorrido mucho más claro',
    entries: [
      {
        kind: 'feature',
        text: 'Ahora tienes un certificado por nivel: termina A1-A2 para desbloquear el suyo y después B1-B2. El mismo diseño imprimible, con el nivel bien visible en el título y un color neutro distinto para cada uno.',
      },
      {
        kind: 'feature',
        text: 'Puedes verificar cualquier certificado desde /verify con su ID; el registro muestra el nivel y distingue certificados emitidos y vinculados a tu cuenta.',
      },
      {
        kind: 'improvement',
        text: 'El sidebar solo contiene navegación y el selector de niveles. Al elegir un nivel, el dashboard muestra únicamente sus sesiones, agrupadas y con su progreso.',
      },
      {
        kind: 'improvement',
        text: 'Dashboard más limpio: lo esencial delante y el resto (métricas, metas, recomendaciones y logros) dentro de “Más herramientas y progreso”.',
      },
      {
        kind: 'improvement',
        text: 'Ejercicios con pista bajo demanda (también con la tecla H), resumen final con precisión real de la ronda, habilidades a repasar y acceso al certificado del nivel.',
      },
    ],
  },
  {
    version: '1.2.9',
    title: 'Conversaciones con contexto y voz siempre lista',
    entries: [
      {
        kind: 'improvement',
        text: 'Los diálogos son ahora escenas reales: ves dónde ocurren y qué se quiere lograr, y las frases siguen un hilo lógico en vez de ser ejemplos sueltos.',
      },
      {
        kind: 'improvement',
        text: 'La voz de las próximas líneas se prepara en segundo plano para que las conversaciones fluyan sin pausas con Google, Kokoro, Piper o la voz del sistema.',
      },
      {
        kind: 'fix',
        text: 'Micrófono más fiable en Android: si el reconocimiento directo falla, se abre el cuadro de voz del sistema, con errores claros y acceso a ajustes.',
      },
      {
        kind: 'feature',
        text: 'Los ejercicios de diálogo ramificado muestran la escena antes de elegir la respuesta.',
      },
      {
        kind: 'feature',
        text: 'Cinco videos nuevos de desarrollo: Git, APIs, CI/CD, daily stand-up y vocabulario técnico, con subtítulos, traducción y preguntas de comprensión.',
      },
      {
        kind: 'improvement',
        text: 'Sesiones más ligeras: como máximo 7 ejercicios por lección y menos repeticiones del mismo tipo de ejercicio.',
      },
      {
        kind: 'improvement',
        text: 'Los ejercicios de ordenar diálogos también muestran la escena, para que las frases tengan contexto.',
      },
      {
        kind: 'improvement',
        text: 'Todas las frases de una lección se preparan con tu voz activa al abrirla: al pulsar Escuchar, el audio ya está listo.',
      },
      {
        kind: 'improvement',
        text: 'Escáner de lecciones (npm run scan:lessons): comprueba que ninguna lección quede desconectada y detecta duplicados o datos rotos.',
      },
      {
        kind: 'fix',
        text: 'Diálogos y ejercicios corregidos: respuestas atribuidas al hablante correcto, traducciones coherentes y sesiones duplicadas eliminadas.',
      },
      {
        kind: 'feature',
        text: 'Siete videos nuevos: inglés para devs, comunicación en equipos, entrevistas técnicas, prompts de IA, ciberseguridad y testing.',
      },
      {
        kind: 'improvement',
        text: 'Los subtítulos propios del reproductor ya no se pelean con los de YouTube: los del video van desactivados y solo se muestran los adaptados.',
      },
      {
        kind: 'improvement',
        text: 'Roadmap más corto y ordenado: se eliminaron 10 sesiones de repetición que copiaban ejercicios de sus lecciones padre.',
      },
    ],
  },
  {
    version: '1.2.8',
    title: 'Voces que funcionan y más videos',
    entries: [
      {
        kind: 'feature',
        text: 'Voz online gratuita e instantánea: si tu navegador no tiene voces (Brave), Piper falla o Kokoro tarda, la app usa Google automáticamente.',
      },
      {
        kind: 'feature',
        text: 'Tres videos nuevos: gestión del tiempo, comunicación clara y correos profesionales, con traducción por frase y resaltado palabra por palabra.',
      },
      {
        kind: 'improvement',
        text: 'La mascota cambia de frase más despacio para una experiencia más tranquila.',
      },
    ],
  },
  {
    version: '1.2.7',
    title: 'Release firmado',
    entries: [
      {
        kind: 'improvement',
        text: 'APK de release firmado con la misma identidad de la app para poder seguir recibiendo actualizaciones.',
      },
      {
        kind: 'improvement',
        text: 'Incluye todas las mejoras de VideoLab y voz de la versión 1.2.6.',
      },
    ],
  },
  {
    version: '1.2.6',
    title: 'VideoLab aún más claro y preciso',
    entries: [
      {
        kind: 'feature',
        text: 'Cinco videos nuevos de internet, la web, algoritmos, presentaciones y hábitos de sueño, con subtítulos y ejercicios.',
      },
      {
        kind: 'feature',
        text: 'Traducción española de cada frase y resaltado de la palabra exacta que se está diciendo, con tiempos reales de YouTube.',
      },
      {
        kind: 'feature',
        text: 'Reproductor propio sin controles de YouTube, pantalla completa a pantalla llena, escucha activa y práctica de huecos por línea.',
      },
      {
        kind: 'improvement',
        text: 'Biblioteca con búsqueda, filtros por nivel, estadísticas y reanudación; resultados del quiz guardados y sincronizados.',
      },
      {
        kind: 'improvement',
        text: 'Estudio de voz unificado con Piper, ajustes de tono y voz, y sesiones más ligeras y consistentes.',
      },
    ],
  },
  {
    version: '1.2.5',
    title: 'Aprende con videos y práctica a tu medida',
    entries: [
      {
        kind: 'feature',
        text: 'VideoLab profesional: biblioteca de videos con miniaturas, subtítulos completos sincronizados, búsqueda, shadowing por línea y comprensión.',
      },
      {
        kind: 'feature',
        text: 'Nuevos ejercicios de emparejamiento, respuesta múltiple, shadowing y diálogos en los que tus respuestas cambian la conversación.',
      },
      {
        kind: 'feature',
        text: 'Test de nivel inicial que recomienda tu primera sesión y configura tu plan de estudio.',
      },
      {
        kind: 'improvement',
        text: 'Repasos rápidos adaptados a tus errores y guardado de frases de los videos en tu diccionario con repetición espaciada.',
      },
      {
        kind: 'improvement',
        text: 'Más de 60 phrasal verbs de uso real y ejercicios de habla en todas las sesiones.',
      },
    ],
  },
  {
    version: '1.2.4',
    title: 'Conversaciones y voces más naturales',
    entries: [
      {
        kind: 'feature',
        text: 'Diálogos tipo Duolingo en las sesiones principales: dos personajes, reproduce la escena completa o repite cada línea.',
      },
      {
        kind: 'improvement',
        text: 'Practica pronunciación con el micrófono y responde preguntas de comprensión después de cada conversación.',
      },
      {
        kind: 'improvement',
        text: 'Cada personaje tiene una voz distinta y las voces se preparan desde el inicio para sonar al instante.',
      },
      {
        kind: 'improvement',
        text: 'Ajuste de “Permisos” visible solo en Android.',
      },
    ],
  },
  {
    version: '1.2.3',
    title: 'Encuentra y practica más rápido',
    entries: [
      {
        kind: 'feature',
        text: 'Búsqueda global de sesiones, bloques, ejercicios y slang.',
      },
      {
        kind: 'feature',
        text: 'Práctica rápida con rondas mixtas: repaso, contenidos nuevos o todo junto.',
      },
      {
        kind: 'improvement',
        text: 'Insights básicos en el inicio: precisión e intentos de un vistazo.',
      },
    ],
  },
  {
    version: '1.2.2',
    title: 'Tus propias lecciones',
    entries: [
      {
        kind: 'feature',
        text: 'Crea lecciones personalizadas con IA desde “Mis lecciones”: pega el JSON, valídalo y practícalo.',
      },
      {
        kind: 'improvement',
        text: 'Prompt optimizado y validación de los ejercicios importados.',
      },
    ],
  },
  {
    version: '1.2.1',
    title: 'Aprende con videos reales',
    entries: [
      {
        kind: 'feature',
        text: 'VideoLab: videos de YouTube con transcripciones adaptadas y sincronizadas.',
      },
      {
        kind: 'feature',
        text: 'Directorio de recursos externos filtrables y con búsqueda.',
      },
    ],
  },
]

/** Current version = newest changelog entry. Keep in sync with package.json. */
export const CURRENT_APP_VERSION = CHANGELOG[0]?.version ?? '0.0.0'
