class_name ResourceNode
extends Node2D
## Recurso coletável (árvore, pedra, planta). Recebe golpes, exige ferramenta quando definido
## e gera drops ao esgotar. Definições vêm de data/resources.json.

const TILE := 16
const TOOL_NAMES := {"axe": "machado", "pickaxe": "picareta"}

var kind: String = ""
var tile: Vector2i = Vector2i.ZERO
var def: Dictionary = {}
var hp: float = 10.0
var world: GameWorld = null
var _flash: float = 0.0


func setup(p_kind: String, p_tile: Vector2i, p_def: Dictionary, p_world: GameWorld) -> void:
	kind = p_kind
	tile = p_tile
	def = p_def
	world = p_world
	hp = float(def.get("hp", 10))
	position = Vector2(tile * TILE) + Vector2(TILE, TILE) * 0.5
	add_to_group("targets")
	queue_redraw()


func _process(delta: float) -> void:
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta)
		queue_redraw()


## info: {"damage": float, "tool": String}. Retorna {"ok": bool, "message": String}.
func receive_hit(info: Dictionary) -> Dictionary:
	var required := str(def.get("tool", ""))
	var used := str(info.get("tool", ""))
	if required != "" and used != required:
		return {"ok": false, "message": "Preciso de um %s para isso." % TOOL_NAMES.get(required, required)}
	hp -= float(info.get("damage", 1.0))
	_flash = 0.12
	if hp <= 0.0:
		world.on_resource_depleted(self, roll_drops())
	else:
		queue_redraw()
	return {"ok": true, "message": ""}


func roll_drops() -> Array:
	var out: Array = []
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	for d in def.get("drops", []):
		if rng.randf() <= float(d["chance"]):
			var n := rng.randi_range(int(d["min"]), int(d["max"]))
			if n > 0:
				out.append({"id": str(d["item"]), "count": n})
	return out


func _draw() -> void:
	var main_color := Color(str(def.get("color", "#2e7d32")))
	var trunk := Color(str(def.get("trunk", "#6d4c41")))
	if _flash > 0.0:
		main_color = main_color.lightened(0.4)
	match str(def.get("shape", "bush")):
		"tree":
			draw_rect(Rect2(-2, 2, 4, 8), trunk)
			draw_circle(Vector2(0, -2), 7.0, main_color)
			draw_circle(Vector2(-2, -5), 3.0, main_color.lightened(0.15))
		"rock":
			var pts := PackedVector2Array([
				Vector2(-7, 4), Vector2(-5, -4), Vector2(0, -6),
				Vector2(5, -4), Vector2(7, 4), Vector2(0, 6)])
			draw_colored_polygon(pts, main_color)
		"cactus":
			draw_rect(Rect2(-2, -7, 4, 13), main_color)
		"crystal":
			draw_colored_polygon(PackedVector2Array([
				Vector2(0, -8), Vector2(5, 0), Vector2(0, 7), Vector2(-5, 0)]), main_color)
		"plant":
			draw_circle(Vector2.ZERO, 3.0, main_color)
			draw_circle(Vector2(2, -2), 1.5, main_color.lightened(0.3))
		_:
			draw_circle(Vector2.ZERO, 4.0, main_color)
