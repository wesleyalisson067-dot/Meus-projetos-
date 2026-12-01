class_name Structure
extends Node2D
## Construção colocada no mundo: fogueira, bancada, baú, cama, parede e tocha.
## Baús têm inventário próprio (12 slots) que é persistido.

const TILE := 16

var type: String = ""
var tile: Vector2i = Vector2i.ZERO
var rotation_deg: int = 0
var inventory: Inventory = null
var world: GameWorld = null


func setup(p_type: String, p_tile: Vector2i, p_world: GameWorld, p_rot: int = 0, saved_items: Array = []) -> void:
	type = p_type
	tile = p_tile
	world = p_world
	rotation_deg = p_rot
	position = Vector2(tile * TILE) + Vector2(TILE, TILE) * 0.5
	if type == "chest":
		inventory = Inventory.new(12)
		inventory.from_array(saved_items)
	add_to_group("interactables")
	queue_redraw()


func interact(player: Player) -> void:
	match type:
		"chest":
			EventBus.chest_requested.emit(self)
		"workbench", "campfire":
			EventBus.station_requested.emit(type)
		"bed":
			player.set_respawn(global_position)
			player.stats.rest()
			EventBus.notification.emit("Você descansou. Ponto de respawn definido.")
		_:
			EventBus.notification.emit("Nada acontece.")


func to_dict() -> Dictionary:
	var items: Array = inventory.to_array() if inventory != null else []
	return {"type": type, "x": tile.x, "y": tile.y, "rot": rotation_deg, "items": items}


func _draw() -> void:
	match type:
		"campfire":
			draw_circle(Vector2(0, 2), 6.0, Color("#5d4037"))
			draw_circle(Vector2(0, -1), 4.0, Color("#ff7043"))
			draw_circle(Vector2(0, -3), 2.0, Color("#ffd54f"))
		"workbench":
			draw_rect(Rect2(-7, -4, 14, 9), Color("#8d6e63"))
			draw_rect(Rect2(-7, 5, 2, 3), Color("#5d4037"))
			draw_rect(Rect2(5, 5, 2, 3), Color("#5d4037"))
		"chest":
			draw_rect(Rect2(-6, -4, 12, 9), Color("#a1887f"))
			draw_rect(Rect2(-6, -1, 12, 1), Color("#4e342e"))
			draw_rect(Rect2(-1, -2, 2, 3), Color("#ffca28"))
		"bed":
			draw_rect(Rect2(-7, -5, 14, 10), Color("#c62828"))
			draw_rect(Rect2(-7, -5, 5, 10), Color("#eeeeee"))
		"wall":
			draw_rect(Rect2(-8, -8, 16, 16), Color("#8d8d8d"))
			draw_rect(Rect2(-8, -8, 16, 16), Color("#616161"), false, 1.0)
		"torch":
			draw_rect(Rect2(-1, -2, 2, 6), Color("#6d4c41"))
			draw_circle(Vector2(0, -3), 2.0, Color("#ffb300"))
		_:
			draw_rect(Rect2(-6, -6, 12, 12), Color.MAGENTA)
