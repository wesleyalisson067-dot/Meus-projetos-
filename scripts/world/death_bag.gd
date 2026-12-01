class_name DeathBag
extends Node2D
## Bolsa no chão: recursos perdidos na morte ou itens que não couberam no inventário.
## Interação com E devolve o que for possível ao jogador.

var items: Array = []
var world: GameWorld = null


func setup(p_world: GameWorld, pos: Vector2, p_items: Array) -> void:
	world = p_world
	position = pos
	items = p_items
	add_to_group("interactables")
	queue_redraw()


func interact(player: Player) -> void:
	var remaining: Array = []
	for it in items:
		var left: int = player.inventory.add(str(it["id"]), int(it["count"]))
		if left > 0:
			remaining.append({"id": str(it["id"]), "count": left})
	items = remaining
	if items.is_empty():
		EventBus.notification.emit("Itens recuperados.")
		world.remove_bag(self)
	else:
		EventBus.notification.emit("Inventário cheio: parte dos itens continua no chão.")
		queue_redraw()


func to_dict() -> Dictionary:
	return {"x": position.x, "y": position.y, "items": items}


func _draw() -> void:
	draw_circle(Vector2(0, 2), 5.0, Color("#6d4c41"))
	draw_rect(Rect2(-3, -5, 6, 3), Color("#8d6e63"))
	draw_circle(Vector2(0, 2), 2.0, Color("#ffd54f"))
