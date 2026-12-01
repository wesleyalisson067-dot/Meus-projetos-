class_name CraftingManager
extends RefCounted
## Regras de fabricação. Receitas vêm de data/recipes.json (sem código novo para adicionar receitas).
## A estação exigida é checada pelo chamador (painel de fabricação).


## Receitas cuja estação está disponível (ex.: ["hand", "campfire"]).
static func recipes_for(stations: Array) -> Array:
	var out: Array = []
	for r in ItemDB.recipes:
		if stations.has(r["station"]):
			out.append(r)
	return out


static func missing_ingredients(recipe: Dictionary, inv: Inventory) -> Array:
	var missing: Array = []
	var ing: Dictionary = recipe["ingredients"]
	for id in ing:
		var need: int = int(ing[id])
		var have: int = inv.count_of(str(id))
		if have < need:
			missing.append("%s x%d" % [ItemDB.item_name(str(id)), need - have])
	return missing


## Tenta fabricar. Retorna "" em caso de sucesso ou o motivo da falha.
static func craft(recipe: Dictionary, inv: Inventory) -> String:
	var missing := missing_ingredients(recipe, inv)
	if not missing.is_empty():
		return "Faltam: " + ", ".join(PackedStringArray(missing))
	var ing: Dictionary = recipe["ingredients"]
	for id in ing:
		inv.remove(str(id), int(ing[id]))
	var result_id: String = recipe["result"]
	var amount: int = recipe["count"]
	if not inv.can_fit(result_id, amount):
		# Devolve os ingredientes: não há espaço para o resultado.
		for id in ing:
			inv.add(str(id), int(ing[id]))
		return "Inventário cheio."
	inv.add(result_id, amount)
	return ""


static func format_ingredients(recipe: Dictionary) -> Array:
	var out: Array = []
	var ing: Dictionary = recipe["ingredients"]
	for id in ing:
		out.append("%s x%d" % [ItemDB.item_name(str(id)), int(ing[id])])
	return out
