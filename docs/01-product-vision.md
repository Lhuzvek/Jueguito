# 01. Product Vision

## Visión
Crear un juego de duelo rápido, social y con identidad propia, que pueda empezar como un prototipo local y evolucionar a un producto multijugador online.

No busca replicar Hearthstone, Card-Jitsu ni otra IP. Debe construir una identidad original: TCG moderno, táctico y rápido, extremadamente simple de aprender y con profundidad emergente.

## Principios innegociables
- Easy to learn, hard to master: pocas reglas, decisiones significativas
- El jugador nunca debe sentirse perdido; estado, acciones y efectos deben ser comprensibles
- La UI debe ser limpia y mantener visible la información importante sin sentirse como formulario o planilla
- Las cartas y sus movimientos deben aportar sensación física mediante interacción y animación, sin sacrificar accesibilidad
- El reveal es el clímax de cada ronda y concentra la tensión del duelo
- Legibilidad y UX tienen prioridad sobre complejidad, ornamentación o cantidad de información
- Toda referencia externa es conceptual; assets, nombres, layouts exactos y recursos visuales deben ser originales

## Público objetivo
- Amigos que quieren jugar en una misma sesión
- Jugadores casuales que buscan partidas cortas
- Equipos que quieran validar el concepto antes de escalarlo

## Valor de producto
- Acceso inmediato
- Partidas de pocos minutos
- Reglas fáciles de entender
- Experiencia local lista para compartir

## Dirección de experiencia a largo plazo
- Sentirse como un TCG moderno sin perder la simplicidad del duelo ni saturar la pantalla
- Priorizar siempre legibilidad, comodidad y comprensión de efectos sobre densidad de información
- Permitir inspeccionar una carta en vista ampliada para leer todos sus datos
- Evolucionar el gesto de juego hacia drag & drop con feedback claro durante arrastre, destino válido y confirmación
- Diseñar un tablero definitivo que aproveche desktop y mobile sin comprimir la información esencial
- Dar a la victoria una presentación más satisfactoria mediante animación y VFX originales, accesibles y no intrusivos
- Construir cada ronda alrededor del ritmo: pensar → elegir → esperar → reveal → resolver → nueva ronda
- Evitar resolución visual instantánea: revelar cartas, comunicar efectos, actualizar HP, mostrar robos y recién entonces habilitar la ronda siguiente

## Dirección responsive
- La experiencia final debe ser completamente jugable en PC y celular
- En celular se priorizará horizontal, manteniendo una experiencia funcional y legible en vertical
- En vertical, el historial podrá ocultarse detrás de un control de menú para reservar espacio al tablero y la mano
- El historial futuro será lateral izquierdo y compacto en pantallas amplias, con detalle completo de cada jugada mediante hover y una alternativa equivalente para touch/focus

## Dirección online y privacidad
- Cada cliente recibe exclusivamente su propia mano y la información pública autorizada
- La mano rival nunca se envía al cliente; no alcanza con ocultarla visualmente
- La carta rival solo se vuelve pública cuando ambos jugadores jugaron y el servidor resuelve la revelación

## Expansión futura
- Sistema de creación y edición de mazos personalizados, posterior a la estabilización del juego online
- Ranked, matchmaking, estadísticas, replay y espectador sobre contratos y snapshots extensibles, sin acoplar esas funciones al motor o a la UI actual
- Esta sección es dirección de producto: no representa alcance implementado ni autoriza adelantar features

## MVP mínimo
- Ingreso de nicknames
- Duelo local 1v1
- Mano visible
- Resolución de rondas
- Historial
- Revancha
