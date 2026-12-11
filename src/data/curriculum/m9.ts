import type { Module } from '../../lib/types'

export const m9: Module = {
  id: 'm9',
  code: 'MOD 09',
  level: 'B1-B2',
  title: 'Situaciones reales: entrevistas, incidentes y demos',
  shortTitle: 'Situaciones Reales',
  description:
    'Práctica contextual para entrevistas, incidentes, RFCs, demos y feedback con ejercicios de escucha, speaking y corrección.',
  sessions: [
    {
      id: 'm9-l1',
      slug: 'entrevista-tecnica-comportamental',
      title: 'Entrevista técnica y comportamental',
      step: 'B1 · Paso 9.1',
      cefr: 'B1',
      summary:
        'Responde con claridad en entrevistas: estructura tu experiencia, impacto y aprendizaje.',
      objectives: [
        'Explicar tu experiencia con ejemplos concretos (STAR).',
        'Hablar de trade-offs y decisiones técnicas.',
        'Practicar respuestas orales y corrección de errores comunes.',
      ],
      pronunciation:
        'In my previous role, I reduced deployment time by 30% by automating our CI pipeline.',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Antes de esta lección',
          body: 'Requiere pasado simple, vocabulario de logros y capacidad de explicar impacto. Esta lección practica STAR y frases de entrevista; escucha/speaking/corrección usan estructuras presentadas aquí.',
        },
        {
          type: 'technique',
          name: 'Estructura STAR (entrevistas)',
          desc: 'Situation (contexto), Task (tu rol/objetivo), Action (lo que hiciste), Result (impacto, idealmente medible). Sé específico y usa verbos claros (implemented, reduced, led, fixed).',
        },
        {
          type: 'phrases',
          title: 'Frases útiles en entrevistas',
          items: [
            {
              en: 'In my previous role, I was responsible for...',
              es: 'En mi rol anterior, era responsable de...',
            },
            {
              en: 'The main challenge was..., so I decided to...',
              es: 'El principal reto era..., así que decidí...',
            },
            {
              en: 'As a result, we reduced latency by 20%.',
              es: 'Como resultado, redujimos la latencia un 20%.',
            },
            {
              en: 'If I could do it again, I would...',
              es: 'Si pudiera hacerlo de nuevo, lo haría...',
            },
          ],
        },
        {
          type: 'vocab',
          title: 'Vocabulario de entrevistas (nuevo o clave aquí)',
          items: [
            {
              en: 'trade-off',
              es: 'compensación / equilibrio entre opciones',
              example: 'There was a trade-off between speed and reliability.',
            },
            {
              en: 'ownership',
              es: 'responsabilidad y autonomía',
              example: 'I took ownership of the migration.',
            },
            {
              en: 'impact',
              es: 'impacto / resultado medible',
              example: 'We measured the impact on error rates.',
            },
            {
              en: 'stakeholder',
              es: 'parte interesada',
              example: 'I communicated updates to stakeholders.',
            },
            {
              en: 'challenge',
              es: 'reto/desafío',
              example: 'The main challenge was high latency.',
            },
            {
              en: 'responsible for',
              es: 'responsable de',
              example: 'I was responsible for the backend service.',
            },
            {
              en: 'as a result',
              es: 'como resultado',
              example: 'As a result, we reduced latency by 20%.',
            },
          ],
        },
        {
          type: 'dialogue',
          title: 'Contestar con impacto (STAR)',
          setting: 'Entrevista técnica, videollamada',
          goal: 'Responder una pregunta de comportamiento con estructura STAR.',
          context:
            'Una entrevistadora pregunta por un reto anterior y el candidato responde con situación, acción, resultado y trade-off.',
          lines: [
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Interviewer',
              en: 'Tell me about a challenge you faced in your previous role.',
              es: 'Cuéntame un reto que enfrentaste en tu rol anterior.',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Candidate',
              en: 'In my previous role, I was responsible for the backend service. Latency was high.',
              es: 'En mi rol anterior era responsable del servicio backend. La latencia era alta.',
            },
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Interviewer',
              en: 'What did you do, and what was the result?',
              es: '¿Qué hiciste y cuál fue el resultado?',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Candidate',
              en: 'I took ownership of the migration and added caching. As a result, we reduced latency by 20%.',
              es: 'Me hice responsable de la migración y añadí caché. Como resultado, redujimos la latencia un 20%.',
            },
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Interviewer',
              en: 'Was there a trade-off?',
              es: '¿Hubo algún trade-off?',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Candidate',
              en: 'Yes, between speed and reliability. I coordinated with stakeholders before deciding.',
              es: 'Sí, entre velocidad y fiabilidad. Coordiné con las partes interesadas antes de decidir.',
            },
          ],
        },
      ],
      exercises: [
        {
          id: 'm9-l1-e1',
          type: 'listen',
          prompt: 'Dictado: escucha y escribe la frase de entrevista.',
          audioText: 'As a result, we reduced latency by twenty percent.',
          answer: 'As a result, we reduced latency by 20%.',
          accept: [
            'As a result we reduced latency by 20 percent',
            'As a result, we reduced latency by 20 percent.',
          ],
          hint: "Empieza con 'As a result,' y escribe el porcentaje con número: '20%'.",
          explanation:
            'Practica comprensión auditiva y números/porcentajes en contexto profesional.',
        },
        {
          id: 'm9-l1-e2',
          type: 'speak',
          prompt: 'Practica tu pronunciación para una respuesta de entrevista.',
          answer: 'I took ownership of the migration and coordinated with stakeholders.',
          hint: 'Habla claro y a ritmo natural.',
          explanation:
            "El objetivo es sonar claro y natural; usa 'took ownership' y 'stakeholders' correctamente.",
        },
        {
          id: 'm9-l1-e3',
          type: 'fix-error',
          prompt: 'Corrige el error común en inglés de entrevista.',
          sentence: 'I am responsible of the backend service.',
          answer: 'I am responsible for the backend service.',
          accept: [
            'I was responsible for the backend service.',
            "I'm responsible for the backend service.",
          ],
          explanation: "En inglés se dice 'responsible for', no 'responsible of'.",
        },
        {
          id: 'm9-l1-e5',
          type: 'choice',
          prompt: 'En una entrevista, ¿qué respuesta suena más concreta y profesional?',
          options: [
            'I did some backend stuff.',
            'I worked on performance, I think.',
            'I reduced API latency by 30% by adding caching and optimizing queries.',
            'I am good at coding.',
          ],
          answer: 2,
          explanation:
            "Las respuestas fuertes incluyen acción y resultado medible ('reduced API latency by 30%...').",
        },
        {
          id: 'm9-l1-e6',
          type: 'builder',
          prompt: "Construye: 'Me hice responsable de la migración.'",
          words: ['I took', 'ownership', 'of the', 'migration.'],
          answer: 'I took ownership of the migration.',
          explanation:
            "'Take ownership' es una frase clave en entrevistas para mostrar responsabilidad y autonomía (vocabulario de esta lección).",
        },
        {
          id: 'm9-l1-e7',
          type: 'choice',
          prompt: 'Según la entrevista, ¿cuál fue el reto principal y qué hizo Leo?',
          options: [
            'Latencia alta; se hizo responsable de la migración y añadió caché.',
            'Pocos tests; reescribió el frontend.',
            'Un incidente; hizo un rollback.',
            'Falta de documentación; escribió las docs.',
          ],
          answer: 0,
          explanation:
            "Leo dice 'Latency was high' y 'I took ownership of the migration and added caching'.",
        },
        {
          id: 'm9-l1-e10',
          type: 'dialogue-branch',
          prompt: 'Elige la mejor respuesta en una entrevista técnica.',
          context:
            'En una entrevista técnica, la entrevistadora pregunta por un bug difícil y qué aprendió de él.',
          steps: [
            {
              speaker: 'Interviewer',
              line: 'Tell me about a hard bug you fixed.',
              choices: [
                {
                  en: 'I tracked down a race condition and rolled back the deploy.',
                  correct: true,
                  feedback: 'Acción concreta + resultado.',
                },
                {
                  en: 'I do not remember any bugs.',
                  correct: false,
                  feedback: 'No aporta experiencia relevante.',
                },
              ],
            },
            {
              speaker: 'Interviewer',
              line: 'And what did you learn from it?',
              choices: [
                {
                  en: 'I added a regression test and documented the trade-off.',
                  correct: true,
                  feedback: 'Aprendizaje concreto y acción posterior.',
                },
                {
                  en: 'Nothing. It was not my bug.',
                  correct: false,
                  feedback: 'No muestra reflexión ni responsabilidad.',
                },
              ],
            },
          ],
          explanation:
            'En una conversación real importa sonar claro, concreto y respetuoso con el turno del otro.',
        },
      ],
    },
    {
      id: 'm9-l2',
      slug: 'incidentes-rfc-demos-feedback',
      title: 'Incidentes, RFCs, demos y feedback',
      step: 'B2 · Paso 9.2',
      cefr: 'B2',
      summary:
        'Comunícate en situaciones críticas y colaborativas: incidentes, propuestas, demos y feedback.',
      objectives: [
        'Reportar incidentes con estado, impacto y próximos pasos.',
        'Explicar una propuesta/RFC y pedir feedback.',
        'Ordenar un diálogo de demo/incidente y practicar role-play.',
      ],
      pronunciation:
        "We're investigating the issue. The current impact is limited to EU users, and we'll share an update in 15 minutes.",
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Antes de esta lección',
          body: 'Integra comunicación de incidentes (M4), propuestas/demos/feedback (M5–M6) y conectores. Los ejercicios combinan listening, orden de diálogo, roleplay y speaking con el vocabulario de esta sesión.',
        },
        {
          type: 'technique',
          name: 'Comunicar en situaciones críticas y colaborativas',
          desc: 'Incidente: estado + impacto + acción + próxima actualización. RFC/propuesta: contexto + propuesta + alternativas/trade-offs. Demo/feedback: pasos claros y comentarios accionables.',
        },
        {
          type: 'phrases',
          title: 'Frases para situaciones reales',
          items: [
            {
              en: "We're investigating the issue and will share an update soon.",
              es: 'Estamos investigando el problema y compartiremos una actualización pronto.',
            },
            { en: 'The goal of this RFC is to...', es: 'El objetivo de este RFC es...' },
            {
              en: 'Let me walk you through the demo.',
              es: 'Déjame mostrarte la demo paso a paso.',
            },
            {
              en: 'Could you clarify what you mean by...?',
              es: '¿Podrías aclarar a qué te refieres con...?',
            },
          ],
        },
        {
          type: 'vocab',
          title: 'Vocabulario clave',
          items: [
            {
              en: 'root cause',
              es: 'causa raíz',
              example: 'We found the root cause in the cache invalidation.',
            },
            {
              en: 'rollback',
              es: 'revertir a una versión anterior',
              example: 'We decided to roll back the release.',
            },
            { en: 'proposal', es: 'propuesta (RFC)', example: 'This proposal simplifies the API.' },
            {
              en: 'actionable feedback',
              es: 'feedback accionable/concreto',
              example: 'Please give actionable feedback on the design.',
            },
          ],
        },
        {
          type: 'dialogue',
          title: 'Aclarar el plan de respaldo tras el incidente',
          setting: 'Slack, #on-call (tras el incidente)',
          goal: 'Aclarar el plan de respaldo y acordar la demo de la solución.',
          context:
            'Tras un incidente, Maya actualiza a Leo sobre la mitigación y revisan juntos el RFC, el plan de respaldo y la demo de la solución.',
          lines: [
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Lead',
              en: "Quick update: we're investigating the 500s. The impact is limited to EU users.",
              es: 'Actualización rápida: estamos investigando los 500. El impacto se limita a usuarios de la UE.',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Dev',
              en: 'Did we find the root cause?',
              es: '¿Encontramos la causa raíz?',
            },
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Lead',
              en: 'Yes, cache invalidation. We decided to roll back the release and will update you in 15 minutes.',
              es: 'Sí, invalidación de caché. Decidimos revertir el despliegue y os actualizamos en 15 minutos.',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Dev',
              en: 'Got it. While that runs, could you give me actionable feedback on my RFC for the fix?',
              es: 'Entendido. Mientras tanto, ¿podrías darme feedback accionable sobre mi RFC para la solución?',
            },
            {
              speaker: 'a',
              name: 'Maya',
              role: 'Lead',
              en: 'Sure. The goal is clear, but we still need to agree on a fallback plan. Let me walk you through the demo first.',
              es: 'Claro. El objetivo está claro, pero todavía debemos acordar un plan de respaldo. Déjame mostrarte primero la demo paso a paso.',
            },
            {
              speaker: 'b',
              name: 'Leo',
              role: 'Dev',
              en: 'Thanks. Before that, could you clarify what you mean by the fallback plan?',
              es: 'Gracias. Antes, ¿podrías aclarar a qué te refieres con el plan de respaldo?',
            },
          ],
        },
      ],
      exercises: [
        {
          id: 'm9-l2-e2',
          type: 'listen',
          prompt: 'Dictado: escucha el mensaje de demo y escríbelo.',
          audioText: 'Let me walk you through the demo. First, I will create a new project.',
          answer: 'Let me walk you through the demo. First, I will create a new project.',
          accept: ["Let me walk you through the demo. First I'll create a new project."],
          hint: "Dos frases: 'Let me walk you through...' y 'First, I will/I'll...'.",
          explanation: 'Frases claras y secuenciales son clave al presentar demos.',
        },
        {
          id: 'm9-l2-e4',
          type: 'speak',
          prompt: 'Practica cómo pedir feedback claro en una revisión/RFC.',
          answer: 'Could you give me actionable feedback on this proposal?',
          hint: 'Pide feedback concreto y accionable.',
          explanation: "'Actionable feedback' pide comentarios específicos que puedas aplicar.",
        },
        {
          id: 'm9-l2-e5',
          type: 'write',
          prompt: 'Escribe un update breve de incidente: impacto + acción + próxima actualización.',
          answer:
            "The issue affects some EU users. We're rolling back now and will share an update in 15 minutes.",
          accept: [
            'The issue affects some EU users. We are rolling back now and will share an update in 15 minutes.',
            "The issue impacts some EU users. We're rolling back and will share an update in 15 minutes.",
          ],
          hint: 'Incluye impacto, acción actual y cuándo habrá próxima actualización.',
          explanation:
            'Un buen update de incidente comunica alcance/impacto, qué se está haciendo ahora y cuándo volverás a informar.',
        },
        {
          id: 'm9-l2-e6',
          type: 'choice',
          prompt:
            'En una propuesta/RFC, quieres explicar el objetivo con claridad. ¿Qué frase encaja mejor?',
          options: [
            'The goal of this RFC is to simplify the deployment process.',
            'RFC goal deploy maybe.',
            'We do deploy thing.',
            'This RFC is deploy.',
          ],
          answer: 0,
          explanation: "Abre la propuesta con un objetivo claro: 'The goal of this RFC is to...'",
        },
        {
          id: 'm9-l2-e11',
          type: 'shadow',
          prompt: 'Escucha y repite en voz alta, con el mismo ritmo.',
          answer: 'State the impact, the action we took, and the next update.',
          hint: 'Tres partes: impacto, acción y siguiente actualización.',
          explanation:
            'Repetir esta estructura en voz alta la deja lista para usarla en el próximo incidente.',
        },
        {
          id: 'm9-l2-e12',
          type: 'fix-error',
          prompt: 'Corrige el error en el reporte del incidente.',
          sentence: 'We roll back the release and we update the channel yesterday.',
          answer: 'We rolled back the release and updated the channel yesterday.',
          hint: "'Yesterday' pide pasado simple y evita repetir 'we'.",
          explanation:
            'En un reporte de incidente, las acciones pasadas van en pasado simple: rolled back / updated.',
        },
      ],
    },
    {
      id: 'm9-l3',
      slug: 'system-design-bajo-presion',
      title: 'System design bajo presión',
      step: 'B2 · Paso 9.3',
      cefr: 'B2',
      summary:
        'Diseña en voz alta bajo presión: aclara requisitos, propone una arquitectura simple y defiende trade-offs.',
      objectives: [
        'Aclarar requisitos y escala antes de proponer una solución.',
        'Explicar una arquitectura en voz alta con números y trade-offs.',
        'Responder follow-ups del entrevistador sin perder el hilo.',
      ],
      pronunciation:
        'Let me clarify the requirements first, then I will walk you through the design.',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Antes de esta lección',
          body: 'Repasa m9-l1 (estructura de entrevista) y el vocabulario de sistema de m6-l2. Aquí practicas producción real: hablar, escribir, roleplay y un diálogo ramificado con follow-ups.',
        },
        {
          type: 'technique',
          name: 'Responde en 4 pasos',
          desc: 'Aclara requisitos (usuarios, lecturas/escrituras, latencia esperada), estima a grandes rasgos, describe la arquitectura en palabras (client → API → cache → database) y cierra con trade-offs y qué mejorarías después.',
        },
        {
          type: 'phrases',
          title: 'Frases para ganar tiempo y estructurar',
          items: [
            {
              en: 'Let me clarify the requirements first.',
              es: 'Déjame aclarar los requisitos primero.',
            },
            {
              en: 'The main bottleneck here would be...',
              es: 'El principal cuello de botella aquí sería...',
            },
            {
              en: 'To keep it simple, I would start with...',
              es: 'Para mantenerlo simple, empezaría con...',
            },
            {
              en: 'That gives us a trade-off between...',
              es: 'Eso nos da un trade-off entre...',
            },
          ],
        },
        {
          type: 'vocab',
          title: 'Vocabulario de system design',
          items: [
            {
              en: 'requirement',
              es: 'requisito',
              example: 'The first requirement is low read latency.',
            },
            {
              en: 'bottleneck',
              es: 'cuello de botella',
              example: 'The database is the bottleneck under load.',
            },
            {
              en: 'throughput',
              es: 'rendimiento / peticiones por segundo',
              example: 'The queue increases throughput but adds delay.',
            },
            {
              en: 'cache',
              es: 'caché',
              example: 'A cache in front of the database cuts latency.',
            },
            {
              en: 'single point of failure',
              es: 'punto único de fallo',
              example: 'One server would be a single point of failure.',
            },
            {
              en: 'trade-off',
              es: 'compensación entre opciones',
              example: 'There is a trade-off between consistency and speed.',
            },
          ],
        },
        {
          type: 'table',
          title: 'Estructura de una respuesta de 3 minutos',
          columns: ['Paso', 'Qué dices', 'Ejemplo'],
          rows: [
            ['1. Requisitos', 'Aclara alcance y números', 'How many users, read or write heavy?'],
            ['2. Arquitectura', 'De lo simple a lo escalable', 'Client → API → cache → database'],
            [
              '3. Trade-offs',
              'Qué ganas y qué pierdes',
              'Caching adds speed but can serve stale data',
            ],
          ],
        },
      ],
      exercises: [
        {
          id: 'm9-l3-e1',
          type: 'choice',
          prompt: 'En una entrevista de system design, ¿qué haces primero?',
          options: [
            'Aclarar requisitos y escala',
            'Escribir código',
            'Elegir la base de datos',
            'Hablar de tu experiencia',
          ],
          answer: 0,
          explanation:
            'Primero acota el problema: usuarios, lecturas/escrituras y latencia esperada. Después diseñas.',
        },
        {
          id: 'm9-l3-e2',
          type: 'builder',
          prompt: "Construye: 'Para mantenerlo simple, empezaría con una API y una base de datos.'",
          words: ['To keep it simple,', 'I would start', 'with an API', 'and a database.'],
          answer: 'To keep it simple, I would start with an API and a database.',
          explanation:
            "'To keep it simple' + 'I would start with...' es la forma educada de proponer un diseño minimalista.",
        },
        {
          id: 'm9-l3-e3',
          type: 'dialogue-branch',
          prompt: 'El entrevistador pregunta por el cuello de botella. ¿Qué respondes?',
          context:
            'Diseño de un acortador de URLs con muchos más lecturas que escrituras y picos de tráfico.',
          steps: [
            {
              speaker: 'Maya',
              line: 'Where would the bottleneck be in this design?',
              choices: [
                {
                  en: 'The main bottleneck would be the database reads, so I would add a cache in front.',
                  correct: true,
                  feedback: 'Identificas el recurso limitado y propones una mitigación.',
                },
                {
                  en: 'I do not know, maybe everywhere.',
                  correct: false,
                  feedback: 'Sé concreto: nombra el recurso limitado y qué harías.',
                },
              ],
            },
            {
              speaker: 'Maya',
              line: 'And if the cache serves stale data?',
              choices: [
                {
                  en: 'I would set a short TTL and invalidate on writes.',
                  correct: true,
                  feedback: 'Reconoces el trade-off y das una solución concreta.',
                },
                {
                  en: 'I would remove the cache entirely.',
                  correct: false,
                  feedback: 'Quitar la caché no escala; mejor gestiona su frescura.',
                },
              ],
            },
          ],
          explanation:
            'En system design se espera que nombres el límite, propongas una mitigación y reconozcas su coste.',
        },
        {
          id: 'm9-l3-e4',
          type: 'speak',
          prompt: 'Explica en voz alta el cuello de botella y una mitigación (30-45 s).',
          answer:
            'The main bottleneck would be the database, so I would add a cache and a read replica.',
          accept: [
            'The main bottleneck is the database, so I would add a cache and a read replica.',
          ],
          hint: 'Usa: "The main bottleneck would be...", "To mitigate it, I would..."',
          explanation:
            'Una respuesta clara nombra el límite, la mitigación y el coste de esa decisión.',
        },
        {
          id: 'm9-l3-e5',
          type: 'roleplay',
          prompt: 'Responde al follow-up del entrevistador.',
          scenario: 'Entrevista de system design para un servicio de pagos con picos de tráfico.',
          goal: 'Justificar una decisión y reconocer un trade-off.',
          answer:
            'I would start with a queue to absorb spikes, because it trades latency for reliability.',
          accept: ['I would use a queue to absorb spikes; it trades latency for reliability.'],
          hint: 'Estructura: decisión → porque → trade-off.',
          explanation:
            'En entrevistas, justificar con "because" y nombrar el trade-off demuestra criterio, no solo memoria.',
        },
        {
          id: 'm9-l3-e6',
          type: 'write',
          prompt: 'Escribe el cierre de tu diseño: límite, trade-off y siguiente mejora.',
          answer:
            'The main limit is the write path. I would shard the database next, at the cost of more complexity.',
          accept: [
            'The main limit is the write path, so I would shard the database next, at the cost of more complexity.',
          ],
          hint: 'Tres frases: límite → trade-off → siguiente paso.',
          explanation:
            'Cerrar con límite, trade-off y siguiente paso deja una impresión de ingeniero senior.',
        },
      ],
    },
    {
      id: 'm9-l4',
      slug: 'depuracion-en-vivo-bajo-presion',
      title: 'Depuración en vivo bajo presión',
      step: 'B2 · Paso 9.4',
      cefr: 'B2',
      summary:
        'Investiga un bug en voz alta: reproduce, acota, propone hipótesis y comunica el arreglo.',
      objectives: [
        'Reproducir y acotar un bug antes de tocar código.',
        'Explicar hipótesis y evidencia en voz alta.',
        'Comunicar el impacto y el arreglo a un entrevistador.',
      ],
      pronunciation:
        'I can reproduce it locally, and the logs point to a timeout in the cache layer.',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Antes de esta lección',
          body: 'Requiere el vocabulario de incidentes de m9-l2 y la estructura de respuesta de m9-l3. Aquí practicas producción real: hablar, escribir, roleplay y follow-ups ramificados.',
        },
        {
          type: 'technique',
          name: 'Depura en voz alta (4 pasos)',
          desc: 'Reproduce (datos y entorno), acota (logs, métricas, bisect), formula una hipótesis (una a la vez) y verifica (un test que falla antes y pasa después). Cierra con impacto y prevención.',
        },
        {
          type: 'phrases',
          title: 'Frases para depurar en una entrevista',
          items: [
            {
              en: 'I can reproduce it locally with the same payload.',
              es: 'Puedo reproducirlo en local con el mismo payload.',
            },
            {
              en: 'The logs point to a timeout in the cache layer.',
              es: 'Los logs apuntan a un timeout en la capa de caché.',
            },
            {
              en: 'My hypothesis is that the retry doubles the load.',
              es: 'Mi hipótesis es que el reintento duplica la carga.',
            },
            {
              en: 'Let me verify that with a failing test first.',
              es: 'Déjame verificarlo con un test que falle primero.',
            },
          ],
        },
        {
          type: 'vocab',
          title: 'Vocabulario de depuración',
          items: [
            {
              en: 'reproduce',
              es: 'reproducir el fallo',
              example: 'I can reproduce it with a 10 MB payload.',
            },
            {
              en: 'root cause',
              es: 'causa raíz',
              example: 'The root cause was a missing timeout.',
            },
            {
              en: 'stack trace',
              es: 'traza del error',
              example: 'The stack trace points to the retry helper.',
            },
            {
              en: 'bisect',
              es: 'bisecar para encontrar el cambio que rompió algo',
              example: 'I bisected the last ten commits.',
            },
            {
              en: 'flaky',
              es: 'intermitente / inestable',
              example: 'The test is flaky under parallel load.',
            },
            {
              en: 'regression',
              es: 'regresión',
              example: 'This is a regression from the last release.',
            },
          ],
        },
        {
          type: 'table',
          title: 'Qué decir en cada fase',
          columns: ['Fase', 'Qué dices', 'Ejemplo'],
          rows: [
            ['Reproducir', 'Datos y entorno', 'It only fails with a 10 MB payload.'],
            ['Acotar', 'Evidencia', 'The p99 latency jumps after the deploy.'],
            ['Arreglar', 'Hipótesis y test', 'I will write a failing test first.'],
          ],
        },
      ],
      exercises: [
        {
          id: 'm9-l4-e1',
          type: 'choice',
          prompt: 'El bug solo ocurre en producción. ¿Qué haces primero?',
          options: [
            'Reproducirlo o acotarlo con logs y métricas',
            'Reescribir el módulo entero',
            'Hacer un deploy a ciegas',
            'Ignorarlo si nadie se ha quejado',
          ],
          answer: 0,
          explanation:
            'Primero evidencia: reproduce o acota. Sin eso, cualquier cambio es una apuesta.',
        },
        {
          id: 'm9-l4-e2',
          type: 'builder',
          prompt: "Construye: 'Puedo reproducirlo en local con los mismos datos.'",
          words: ['I can', 'reproduce it locally', 'with the same', 'payload.'],
          answer: 'I can reproduce it locally with the same payload.',
          explanation:
            "'I can + verbo base' para capacidad, y 'with the same payload' describe las condiciones.",
        },
        {
          id: 'm9-l4-e3',
          type: 'dialogue-branch',
          prompt: 'El entrevistador pregunta por el siguiente paso. ¿Qué respondes?',
          context: 'Investigas un bug intermitente en un endpoint de pagos bajo carga.',
          steps: [
            {
              speaker: 'Maya',
              line: 'The error is intermittent. Where do you start?',
              choices: [
                {
                  en: 'I would check the logs and metrics for the failing requests, then try to reproduce it.',
                  correct: true,
                  feedback: 'Evidencia primero y después reproducción.',
                },
                {
                  en: 'I would restart the server and hope it goes away.',
                  correct: false,
                  feedback: 'Reiniciar oculta el problema; busca la causa.',
                },
              ],
            },
            {
              speaker: 'Maya',
              line: 'You found a timeout in the cache. What now?',
              choices: [
                {
                  en: 'I would write a failing test, then check whether the retry doubles the load.',
                  correct: true,
                  feedback: 'Hipótesis comprobable y test primero.',
                },
                {
                  en: 'I would remove the cache in production right away.',
                  correct: false,
                  feedback: 'Cambiar producción sin evidencia es arriesgado.',
                },
              ],
            },
          ],
          explanation:
            'En una entrevista valoran que muestres evidencia, hipótesis y un test antes del arreglo.',
        },
        {
          id: 'm9-l4-e4',
          type: 'speak',
          prompt: 'Explica en voz alta cómo acotarías un bug intermitente (30-45 s).',
          answer:
            'I would check the logs and metrics first, then reproduce it locally with the same payload.',
          accept: [
            'I would look at the logs and metrics first, then try to reproduce it with the same data.',
          ],
          hint: 'Usa: "First I would...", "My hypothesis is...", "Then I would verify it..."',
          explanation: 'Una respuesta clara ordena evidencia, hipótesis y verificación.',
        },
        {
          id: 'm9-l4-e5',
          type: 'roleplay',
          prompt: 'Responde al entrevistador.',
          scenario: 'Entrevista backend: un endpoint de pagos falla bajo carga.',
          goal: 'Explicar el impacto y proponer el siguiente paso con evidencia.',
          answer:
            'The impact is failed payments, so I would first check the error rate and roll back if it keeps growing.',
          accept: [
            'The impact is failed payments, so I would check the error rate first and roll back if needed.',
          ],
          hint: 'Impacto → evidencia → decisión.',
          explanation:
            'Comunicar impacto y una decisión clara es lo que espera un entrevistador senior.',
        },
        {
          id: 'm9-l4-e6',
          type: 'write',
          prompt: 'Escribe el resumen del incidente: causa raíz, arreglo y prevención.',
          answer:
            'The root cause was a cache timeout under load. I added a retry limit and a test, and we will alert on p99 latency.',
          accept: [
            'The root cause was a cache timeout. I added a retry limit and a test, and we will alert on p99 latency.',
          ],
          hint: 'Tres frases: causa → arreglo → prevención.',
          explanation: 'Un buen cierre conecta causa raíz, arreglo y prevención.',
        },
      ],
    },
  ],
}
