# Plan de estudio de 8 horas — diseño corto

**Por qué:** el usuario estudia 8 h al día y la app solo guía 5-15 min. Necesita un tema por día, cerrarlo con una evaluación, retomarlo después y tachar lo hecho.

## Qué hace
- **Un tema por día** (una lección). Cada 6 temas aprobados, el siguiente día es **evaluación semanal**.
- Cada día se crea al pulsar «Empezar el día» (elige 1-8 h). Sus tareas se tachan:
  repaso de palabras · repaso de temas · lección · visualizar la escena · explicar como a un niño (Feynman) · escuchar · dictado · entrevista · conversación con Claude · cierre.
- **Contexto real:** cada lección tiene una situación (daily, equipo técnico, negocio o entrevista) con escena, 5 frases con su gramática y un papel para Claude.
- **Cierre del día:** ejercicios del tema + frases del español al inglés. Se aprueba con 80 %. Si no, el tema vuelve al día siguiente.
- **Repaso de temas:** los temas de hace 1, 3, 7 y 14 *días de estudio* (no de calendario: saltarse un día no pierde repasos), más los fallados en la última semanal.
- **Semanal:** prueba escrita, dictado y conversación, con una nota por parte. Se cierra con las tres.
- **Avance por temas:** lista de los temas de cada nivel, tachados al aprobarlos, con su nota.

## Reglas
- Día sin cerrar → al día siguiente continúa el mismo, con lo tachado y lo escrito (los repasos se hacen de nuevo).
- Nivel sin lecciones nuevas → se repasa el tema estudiado hace más tiempo.
- El cierre exige la lección completada. Se puede repetir; cuenta la mejor nota.
- El tiempo del plan es el objetivo de las tareas tachadas; el medido en la app se muestra aparte.

## Enfoques
- **Claude con la cuenta del usuario (elegido):** la app prepara el mensaje, se conversa en claude.ai y se anota la nota. Coste 0.
- Claude por API dentro de la app: más cómodo, pero con coste; rompe la regla de coste 0 y la decisión «sin LLM en la app».
- Dictado con `speechSynthesis` del navegador (elegido) frente a audios grabados: coste 0, sin archivos ni micrófono.

## Datos
Tabla `dias_estudio` (PK usuario+fecha). Se amplían dos límites: meta diaria hasta 480 min y actividad hasta 16 h al día. Migración compatible hacia atrás.

## Fuera de alcance
Contenido C1, grabar voz, corrección automática de textos libres (la hace Claude en la conversación).

## Pruebas
Flujo feliz (unit, integración, un E2E) y seguridad: rutas protegidas, guardas en acciones, datos propios.
