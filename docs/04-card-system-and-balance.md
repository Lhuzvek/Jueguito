# 04. Card System and Balance

## Sistema elemental
- Ember
- Rill
- Gale
- Moss
- Crystal
- Shade

## Ventajas y desventajas
- Ember gana contra Moss y Crystal; pierde contra Rill y Shade
- Rill gana contra Ember y Shade; pierde contra Gale y Crystal
- Gale gana contra Rill y Crystal; pierde contra Moss y Shade
- Moss gana contra Gale y Shade; pierde contra Ember y Crystal
- Crystal gana contra Ember y Moss; pierde contra Gale y Rill
- Shade gana contra Gale y Rill; pierde contra Crystal y Moss

## Bonus elemental
- +2 si hay ventaja
- -2 si hay desventaja
- 0 si es neutral

## Efectos del MVP
- Win+1: si gana la ronda, suma +1 al daño final infligido
- Guard1: reduce el daño recibido en 1, mínimo 0
- Draw1: roba 1 carta extra antes del robo normal de fin de ronda, si hay espacio y quedan cartas
- Tie+1: en empate, hace 1 daño al rival

## Balance del MVP
- Se mantienen efectos simples
- No se agregan reglas persistentes complejas
- El rango de poder y efectos se mantiene legible

## Mazo base de quickplay
- Cada jugador usa las mismas 16 definiciones: `emberling`, `cinderfin`, `heatBloom`, `emberCoil`, `sunstep`, `reedrunner`, `rainroot`, `siltBurst`, `tideLens`, `driftVeil`, `zephyrSprite`, `windVane`, `gustSlice`, `skyThread`, `driftSigil` y `mossback`.
- La composición es idéntica, pero el servidor mezcla cada copia de forma independiente antes de repartir cuatro cartas.
- Los IDs permanecen canónicos; la traducción es exclusivamente visual.

## Lista exacta de cartas del MVP

| Nombre | Elemento | Tipo | Poder base | Efecto | Rareza |
|---|---|---|---:|---|---|
| Emberling | Ember | Criatura | 2 | Win+1 | Common |
| Cinderfin | Ember | Criatura | 3 | Win+1 | Rare |
| Heat Bloom | Ember | Técnica | 2 | Draw1 | Common |
| Ember Coil | Ember | Energía | 1 | Win+1 | Common |
| Sunstep | Ember | Técnica | 3 | Guard1 | Rare |
| Reedrunner | Rill | Criatura | 2 | Win+1 | Common |
| Rainroot | Rill | Criatura | 3 | Guard1 | Rare |
| Silt Burst | Rill | Técnica | 2 | Win+1 | Common |
| Tide Lens | Rill | Energía | 1 | Draw1 | Common |
| Drift Veil | Rill | Modificador | 1 | Guard1 | Rare |
| Zephyr Sprite | Gale | Criatura | 2 | Win+1 | Common |
| Wind Vane | Gale | Energía | 1 | Draw1 | Common |
| Gust Slice | Gale | Técnica | 2 | Win+1 | Common |
| Sky Thread | Gale | Técnica | 3 | Tie+1 | Rare |
| Drift Sigil | Gale | Modificador | 1 | Guard1 | Rare |
| Mossback | Moss | Criatura | 3 | Guard1 | Common |
| Flarecap | Moss | Criatura | 2 | Win+1 | Rare |
| Mud Veil | Moss | Técnica | 2 | Guard1 | Common |
| Moss Seed | Moss | Energía | 1 | Draw1 | Common |
| Stone Talisman | Moss | Modificador | 1 | Guard1 | Rare |
| Prism Wisp | Crystal | Criatura | 2 | Tie+1 | Common |
| Glasswing | Crystal | Criatura | 3 | Win+1 | Rare |
| Static Thread | Crystal | Técnica | 2 | Tie+1 | Rare |
| Prism Charge | Crystal | Energía | 1 | Draw1 | Common |
| Lantern Veil | Crystal | Modificador | 1 | Guard1 | Rare |
| Shade Moth | Shade | Criatura | 2 | Guard1 | Common |
| Duskpaw | Shade | Criatura | 3 | Draw1 | Rare |
| Night Thread | Shade | Técnica | 2 | Win+1 | Common |
| Shadow Coil | Shade | Energía | 1 | Win+1 | Common |
| Echo Loom | Shade | Modificador | 1 | Tie+1 | Rare |

## Reglas de implementación
- El motor debe cargar estas cartas desde un catálogo central.
- El efecto de cada carta debe mapearse a una lógica simple del motor.
- No se agregarán efectos complejos al MVP.
