class_name PlacementSystem
extends RefCounted
## Colocação de construções: pré-visualização, rotação, validação e só então consumo do item.

const REACH := 48.0

var active: bool = false
var rotation_deg: int = 0
var preview_tile: Vector2i = Vector2i.ZERO
var preview_valid: bool = false
var structure_type: String = ""
var item_id: String = ""


## Atualiza a pré-visualização a partir do item segurado e do mouse.
func update(world: GameWorld, player: Player) -> void:
	item_id = player.held_id()
	active = item_id != "" and ItemDB.is_placeable(item_id)
	if not active:
		preview_valid = false
		return
	structure_type = str(ItemDB.get_item(item_id)["place"])
	preview_tile = GameWorld.world_to_tile(world.get_global_mouse_position())
	var in_reach := player.position.distance_to(GameWorld.tile_center(preview_tile)) <= REACH
	preview_valid = in_reach and world.can_place(preview_tile)


func rotate() -> void:
	rotation_deg = (rotation_deg + 90) % 360


## Tenta construir no tile de pré-visualização. Só consome o item se a construção for válida.
func try_place(world: GameWorld, player: Player) -> bool:
	update(world, player)
	if not active:
		return false
	if not preview_valid:
		EventBus.notification.emit("Local inválido para construir.")
		return false
	if not player.inventory.remove(item_id, 1):
		return false
	world.add_structure(structure_type, preview_tile, rotation_deg)
	return true
