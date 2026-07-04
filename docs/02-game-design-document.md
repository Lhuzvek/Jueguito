# 02. Game Design Document

## Concepto
Un duelo elemental por rondas donde cada jugador elige una carta, se comparan los valores de combate y se resuelven efectos post-resolución.

## Loop principal
1. Ambos jugadores eligen una carta.
2. Se comparan los valores de combate.
3. Se aplica daño.
4. Las cartas jugadas pasan al descarte.
5. Se resuelven efectos, incluido el robo extra de Draw1.
6. Cada jugador realiza el robo normal de fin de ronda si tiene espacio y mazo.
7. Se repite hasta que uno quede sin vida.

## Experiencia de juego
- Partida corta
- Reglas legibles
- Pocas decisiones por ronda
- Profundidad a través de elementos y efectos

## MVP de UX
- Pantalla de inicio
- Ingreso de nickname
- Tablero de duelo responsive con ronda y fase visibles
- Estado de cada jugador con HP, mazo, mano y descarte
- Mano visible con cartas diferenciadas por elemento, poder, efecto, rareza y selección
- Confirmación clara cuando ambos jugadores prepararon sus cartas
- Resultado de ronda con poder base, bonus elemental, valor de combate, efecto y daño final
- Historial de rondas en orden reciente con nombres y cartas legibles
- Pantalla de victoria con ronda decisiva y revancha destacada
- Selector de idioma ES/EN/PT con español por defecto y preferencia persistida localmente

## Localización de UI
- Todos los textos visibles de navegación, preparación, duelo, historial, resultado y revancha salen de diccionarios centralizados
- Español (`es`) es el idioma inicial; inglés (`en`) y portugués (`pt`) pueden seleccionarse en cualquier pantalla
- Los IDs, nombres canónicos y elementos internos permanecen estables, pero su presentación visible se localiza en ES/EN/PT
- Las 30 cartas actuales tienen nombre localizado en español y portugués; inglés conserva el nombre canónico
- Elementos, tipos, rarezas y explicaciones de efectos se traducen sin alterar reglas ni datos del catálogo
- Las explicaciones localizadas describen Win+1, Guard1, Draw1 y Tie+1 sin modificar su lógica

## Principios de interacción local
- La UI representa el estado producido por el motor y no recalcula resultados
- La selección específica permanece oculta en la mesa compartida y se representa con una carta preparada boca abajo
- Cuando ambos jugadores están listos, las cartas se revelan juntas en el centro y se presenta el resultado del motor
- Cada ronda requiere una acción explícita para resolver y otra para avanzar
- El feedback visual no altera reglas, orden de efectos ni estado del duelo

## Evolución aprobada del modo local — No implementada
- El jugador elegirá perspectiva Player A o Player B antes de comenzar
- Solo verá su propia mano; la mano y selección del rival permanecerán ocultas
- El oponente será un bot simple que enviará una intención válida sin introducir reglas nuevas ni acceder desde la UI a información privada
- La UI de duelo consumirá la misma vista por jugador y el mismo contrato de servicio previstos para online
- El prototipo compartido actual con ambas manos visibles se conserva únicamente como estado histórico/QA hasta que esta migración tenga una tarea propia

## Composición del tablero local
- Zona del rival arriba, con mano visible únicamente por tratarse de QA en una máquina
- Campo central con dos espacios para cartas preparadas o reveladas
- Zona del jugador local abajo, con su mano al pie del tablero
- Mazo y descarte representados como pilas visuales con conteos
- En desktop, historial lateral; en mobile, tablero vertical, manos horizontales desplazables e historial debajo
- Animaciones sutiles para preparación, revelación y transición de HP, con soporte para movimiento reducido
- El layout compacto reduce alturas de cartas y paneles; el historial puede plegarse y solo ocupa una columna lateral en pantallas muy anchas

## Alcance de la UI local
- Fase 2 UI local cerrada con observaciones: flujo y layout completos para QA, sin suite automatizada DOM/visual
- La UI local es una herramienta de testing y QA manual para probar el motor, las reglas y el flujo completo en una sola máquina
- Puede mostrar ambas manos y selecciones porque los dos jugadores comparten el mismo navegador durante estas pruebas
- No representa la experiencia final del juego online ni debe usarse como referencia de privacidad o seguridad
- Que una carta esté oculta o visible mediante React o CSS no constituye un control de seguridad

## Experiencia online futura
- Cada jugador jugará desde su propio navegador y solo verá las cartas de su propia mano
- La selección será privada hasta que el servidor resuelva la ronda
- Del rival solo se expondrán HP, cantidades públicas de mano, mazo y descarte, la carta ya revelada y el historial público
- La vista online se construirá a partir de información filtrada por jugador; el cliente no recibirá la mano ni la selección privada del rival

## Objetivos futuros de interacción y presentación
- Click o activación por teclado sobre una carta abrirá una vista ampliada con toda su información
- Jugar una carta podrá hacerse mediante drag & drop hacia una zona válida, con feedback visible antes de confirmar
- La interacción tendrá una alternativa accesible sin drag para teclado, touch asistido y usuarios con movilidad reducida
- El historial definitivo ocupará un panel lateral izquierdo compacto en desktop; hover, focus o tap revelarán el detalle completo
- En mobile horizontal se priorizarán tablero y mano; en vertical el historial podrá abrirse desde un botón y no ocupar espacio permanente
- Los efectos deberán comunicar con extrema claridad qué ocurrió, a quién afectó y qué valores cambiaron
- Victoria, derrota y resolución podrán incorporar animaciones/VFX originales respetando movimiento reducido
- El reveal seguirá una secuencia perceptible: cartas al centro → revelación → efectos → HP → robos → siguiente ronda
- La duración y el feedback podrán acelerarse o reducirse por accesibilidad sin alterar el resultado autoritativo

Estos objetivos no están implementados y deberán dividirse en tareas pequeñas con criterios de accesibilidad, responsive y tests propios.

## Timer y PASS — Exploración, no regla vigente
- Un timer futuro será autoritativo en servidor; el cliente solo presentará tiempo/estado recibido
- La tensión visual usará una identidad original del tablero, como una grieta u otro recurso propio, sin copiar indicadores icónicos de terceros
- `PASS` se evalúa como intención futura equivalente a jugar una carta; todavía no forma parte de las reglas ni de los contratos implementados
- Un timeout podría producir PASS automático únicamente después de una decisión de producto, especificación de reglas y tests explícitos

## Exploraciones futuras fuera del alcance actual
- Evaluar rondas con 2 o 3 cartas jugadas simultáneamente
- Explorar cartas de apoyo, preparación, defensa y modificadores más complejos
- Explorar combos entre cartas
- Incorporar creación y edición de mazos personalizados después de estabilizar identidad, persistencia y juego online
- Cualquier exploración requerirá diseño, balance, actualización de reglas, motor y tests antes de implementarse
