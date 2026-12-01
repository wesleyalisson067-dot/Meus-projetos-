extends Node
## Banco de itens e receitas (autoload ItemDB). Dados vêm de data/items.json e data/recipes.json.

var items: Dictionary = {}
var recipes: Array = []


func _ready() -> void:
	var raw_items: Variant = DataLoader.read_json("res://data/items.json")
	if raw_items is Dictionary:
		items = raw_items
	var raw_recipes: Variant = DataLoader.read_json("res://data/recipes.json")
	if raw_recipes is Array:
		for r in raw_recipes:
			recipes.append(_normalize_recipe(r))


func _normalize_recipe(r: Dictionary) -> Dictionary:
	# JSON devolve números como float; normaliza para int.
	var ingredients := {}
	var raw_ing: Dictionary = r["ingredients"]
	for key in raw_ing:
		ingredients[str(key)] = int(raw_ing[key])
	return {
		"id": str(r["id"]),
		"result": str(r["result"]),
		"count": int(r["count"]),
		"station": str(r["station"]),
		"ingredients": ingredients,
	}


func has_item(id: String) -> bool:
	return items.has(id)


func get_item(id: String) -> Dictionary:
	var v: Variant = items.get(id, {})
	return v if v is Dictionary else {}


func item_name(id: String) -> String:
	return str(get_item(id).get("name", id))


func stack_max(id: String) -> int:
	return int(get_item(id).get("stack", 1))


func is_placeable(id: String) -> bool:
	return get_item(id).has("place")


func color_of(id: String) -> Color:
	return Color(str(get_item(id).get("color", "#ffffff")))
