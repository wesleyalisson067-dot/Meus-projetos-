extends Node
## Barramento de eventos global (autoload EventBus).
## Sistemas se comunicam por sinais, sem referências diretas entre si.

signal notification(text: String)
signal inventory_changed
signal player_died
signal player_respawned
signal xp_gained(amount: int)
signal level_up(new_level: int)
signal day_started(day: int)
signal night_started(day: int)
signal game_saved
signal chest_requested(chest: Node)
signal station_requested(station: String)
