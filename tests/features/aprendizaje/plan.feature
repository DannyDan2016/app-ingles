# language: es
@aprendizaje @regresion @local-only
Característica: Plan de estudio del día

  @a11y
  Escenario: Empiezo el día, tacho las tareas y apruebo el tema
    Dado que tengo una cuenta con nivel "A2"
    Cuando inicio mi día de "8 horas"
    Y tacho la tarea "Escucha"
    Entonces la tarea "Escucha" queda tachada
    Y la página no tiene violaciones de accesibilidad graves
    Cuando explico el tema como a un niño
    Y completo el dictado escribiendo bien las frases
    Y guardo una nota de 85 en la conversación con Claude
    Y estudio la lección del plan
    Y hago la evaluación del día sin fallos
    Entonces la tarea "Explícalo como a un niño" queda tachada
    Y la tarea "Dictado" queda tachada
    Y la tarea "Conversa con Claude" queda tachada
    Y la tarea "Estudia el tema de hoy" queda tachada
    Y el tema "A Small Commit" aparece aprobado en mi avance por temas
    Y la página no tiene violaciones de accesibilidad graves
