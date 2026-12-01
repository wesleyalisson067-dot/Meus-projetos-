extends SceneTree
## Testes headless (sem janela) da lógica de dados.
## Execução:  godot --headless -s res://tests/run_tests.gd
## Autoloads (ItemDB, GameManager) são carregados antes da primeira frame.

var _failures: int = 0
var _frames: int = 0


func _process(_delta: float) -> bool:
	_frames += 1
	if _frames < 3:
		return false
	_run()
	print("Resultado: %s (%d falha(s))" % ["OK" if _failures == 0 else "FALHOU", _failures])
	quit(1 if _failures > 0 else 0)
	return true


func _check(cond: bool, label: String) -> void:
	print(("  [ok] " if cond else "  [FALHA] ") + label)
	if not cond:
		_failures += 1


func _run() -> void:
	_test_inventory()
	_test_generator()
	_test_crafting()


func _test_inventory() -> void:
	print("Inventário")
	var inv := Inventory.new(3)
	_check(inv.add("wood", 200) == 50, "overflow devolve o que não coube (3 slots x 50)")
	_check(inv.count_of("wood") == 150, "contagem total correta")
	_check(inv.remove("wood", 20), "remove itens existentes")
	_check(inv.count_of("wood") == 130, "contagem após remoção")
	_check(not inv.remove("stone", 1), "não remove item inexistente")

	var tools := Inventory.new(2)
	tools.add("improvised_axe", 1)
	_check(tools.slots[0].has("dur"), "ferramenta recebe durabilidade")
	tools.damage_tool(0)
	_check(int(tools.slots[0]["dur"]) == 39, "uso reduz durabilidade em 1")

	var copy := Inventory.new(3)
	copy.from_array(inv.to_array())
	_check(copy.count_of("wood") == 130, "inventário sobrevive a ida e volta (serialização)")


func _test_generator() -> void:
	print("Geração de mundo")
	var a := WorldGenerator.new(12345)
	var b := WorldGenerator.new(12345)
	var same := true
	for x in range(-40, 40, 3):
		for y in range(-40, 40, 3):
			var t := Vector2i(x, y)
			if a.biome_at(t) != b.biome_at(t) or a.terrain_at(t) != b.terrain_at(t):
				same = false
	_check(same, "mesma seed gera o mesmo mundo")

	var other := WorldGenerator.new(999)
	var differs := false
	for x in range(-40, 40, 3):
		if a.terrain_at(Vector2i(x, 0)) != other.terrain_at(Vector2i(x, 0)):
			differs = true
	_check(differs, "seeds diferentes geram mundos diferentes")

	var spawn := a.find_spawn()
	_check(a.is_walkable(spawn), "spawn é caminhável")
	_check(a.biome_at(spawn) in ["forest", "field"], "spawn está em bioma inicial")


func _test_crafting() -> void:
	print("Fabricação")
	var inv := Inventory.new(10)
	inv.add("branch", 2)
	inv.add("stone", 3)
	inv.add("fiber", 2)
	var recipe: Dictionary = {}
	for r in ItemDB.recipes:
		if r["id"] == "improvised_axe":
			recipe = r
	_check(not recipe.is_empty(), "receita do machado existe em recipes.json")
	_check(CraftingManager.craft(recipe, inv) == "", "fabricação com ingredientes suficientes")
	_check(inv.has("improvised_axe", 1), "machado entregue ao inventário")
	_check(not inv.has("stone", 1), "ingredientes consumidos")
	_check(CraftingManager.craft(recipe, inv) != "", "fabricação recusada sem ingredientes")
