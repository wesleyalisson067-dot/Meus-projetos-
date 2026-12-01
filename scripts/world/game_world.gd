class_name GameWorld
extends Node2D
## Mundo do jogo: chunks carregados ao redor do jogador, recursos, criaturas,
## construções, bolsas e persistência de todas as alterações feitas pelo jogador.

const TILE := 16
const CHUNK := 16
const LOAD_RADIUS := 2
const CREATURE_ATTEMPTS := 3
const SAFE_SPAWN_RADIUS := 12.0
const STRUCTURE_ITEMS := {"wall": "wall_wood"}
const STATION_RANGE := 48.0

const CREATURE_SCRIPT := preload("res://scripts/entities/creature.gd")

var gen: WorldGenerator = null
var world_seed: int = 0
var spawn_tile: Vector2i = Vector2i.ZERO
var player: Player = null
var placement: PlacementSystem = PlacementSystem.new()

var resources: Dictionary = {}          # Vector2i -> ResourceNode (chunks carregados)
var structures: Dictionary = {}         # Vector2i -> Structure (persistente)
var bags: Array = []                    # DeathBag
var loaded_chunks: Dictionary = {}      # Vector2i -> true
var creatures_by_chunk: Dictionary = {} # Vector2i -> Array de Creature
var _removed: Dictionary = {}           # "x,y" -> true (recursos já coletados, persistente)
var _last_chunk: Vector2i = Vector2i(999999, 999999)
var _modulate: CanvasModulate = null
var _resource_defs: Dictionary = {}
var _creature_defs: Dictionary = {}


# --- Coordenadas ----------------------------------------------------------------

static func world_to_tile(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x / TILE), floori(p.y / TILE))


static func tile_center(t: Vector2i) -> Vector2:
	return Vector2(t * TILE) + Vector2(TILE, TILE) * 0.5


static func chunk_of_tile(t: Vector2i) -> Vector2i:
	return Vector2i(floori(float(t.x) / CHUNK), floori(float(t.y) / CHUNK))


static func _key(t: Vector2i) -> String:
	return "%d,%d" % [t.x, t.y]


# --- Inicialização --------------------------------------------------------------

func start(p_seed: int, save: Dictionary = {}) -> void:
	world_seed = p_seed
	gen = WorldGenerator.new(p_seed)
	spawn_tile = gen.find_spawn()
	_resource_defs = _load_dict("res://data/resources.json")
	_creature_defs = _load_dict("res://data/creatures.json")

	_modulate = CanvasModulate.new()
	add_child(_modulate)

	for key in save.get("removed", []):
		_removed[str(key)] = true
	for s in save.get("structures", []):
		_spawn_structure(str(s["type"]), Vector2i(int(s["x"]), int(s["y"])), int(s.get("rot", 0)), s.get("items", []))

	player = Player.new()
	add_child(player)
	player.setup(self)
	if save.has("player"):
		player.from_dict(save["player"])
	else:
		player.place_at(tile_center(spawn_tile))

	for b in save.get("bags", []):
		spawn_bag(Vector2(float(b["x"]), float(b["y"])), b["items"])

	_refresh_chunks(true)
	queue_redraw()


func _load_dict(path: String) -> Dictionary:
	var v: Variant = DataLoader.read_json(path)
	return v if v is Dictionary else {}


func _process(_delta: float) -> void:
	if player == null:
		return
	_refresh_chunks(false)
	placement.update(self, player)
	_modulate.color = Color.WHITE.lerp(Color(0.35, 0.38, 0.62), 1.0 - TimeManager.daylight())
	queue_redraw()


# --- Chunks ---------------------------------------------------------------------

func _refresh_chunks(force: bool) -> void:
	var pc := chunk_of_tile(world_to_tile(player.position))
	if not force and pc == _last_chunk:
		return
	_last_chunk = pc
	var needed := {}
	for cy in range(pc.y - LOAD_RADIUS, pc.y + LOAD_RADIUS + 1):
		for cx in range(pc.x - LOAD_RADIUS, pc.x + LOAD_RADIUS + 1):
			var c := Vector2i(cx, cy)
			needed[c] = true
			if not loaded_chunks.has(c):
				_load_chunk(c)
	for c in loaded_chunks.keys():
		if not needed.has(c):
			_unload_chunk(c)


func _load_chunk(c: Vector2i) -> void:
	loaded_chunks[c] = true
	creatures_by_chunk[c] = []
	var base := c * CHUNK
	for ly in CHUNK:
		for lx in CHUNK:
			var t := base + Vector2i(lx, ly)
			if structures.has(t) or _removed.has(_key(t)):
				continue
			var kind := gen.resource_at(t, gen.biome_at(t))
			if kind != "" and not resources.has(t):
				_spawn_resource(kind, t)

	var rng := RandomNumberGenerator.new()
	rng.seed = hash([world_seed, c.x, c.y])
	for attempt in CREATURE_ATTEMPTS:
		var ct := base + Vector2i(rng.randi_range(0, CHUNK - 1), rng.randi_range(0, CHUNK - 1))
		_try_spawn_creature(c, ct, rng)


func _unload_chunk(c: Vector2i) -> void:
	loaded_chunks.erase(c)
	for t in resources.keys():
		if chunk_of_tile(t) == c:
			resources[t].queue_free()
			resources.erase(t)
	for cr in creatures_by_chunk.get(c, []):
		if is_instance_valid(cr):
			cr.queue_free()
	creatures_by_chunk.erase(c)


func _spawn_resource(kind: String, t: Vector2i) -> void:
	var rn := ResourceNode.new()
	add_child(rn)
	rn.setup(kind, t, _resource_defs.get(kind, {}), self)
	resources[t] = rn


func _try_spawn_creature(c: Vector2i, t: Vector2i, rng: RandomNumberGenerator) -> void:
	if not is_walkable_tile(t):
		return
	var table: Dictionary = gen.biome_info(gen.biome_at(t)).get("creatures", {})
	for kind in table:
		if rng.randf() < float(table[kind]):
			var safe_zone := Vector2(t - spawn_tile).length() <= SAFE_SPAWN_RADIUS
			var cr: Creature = CREATURE_SCRIPT.new()
			add_child(cr)
			cr.setup(str(kind), _creature_defs.get(kind, {}), tile_center(t), self, safe_zone)
			creatures_by_chunk[c].append(cr)
			return


# --- Colisão --------------------------------------------------------------------

func is_blocked(t: Vector2i) -> bool:
	return structures.has(t) or resources.has(t)


func is_walkable_tile(t: Vector2i) -> bool:
	return gen.is_walkable(t) and not is_blocked(t)


## Verdadeiro se a caixa (centro, tamanho) inteira estiver sobre tiles livres.
func is_free_box(center: Vector2, size: Vector2) -> bool:
	var hx := size.x * 0.5
	var hy := size.y * 0.5
	var corners := [
		center + Vector2(-hx, -hy), center + Vector2(hx, -hy),
		center + Vector2(-hx, hy), center + Vector2(hx, hy)]
	for p in corners:
		if not is_walkable_tile(world_to_tile(p)):
			return false
	return true


func can_place(t: Vector2i) -> bool:
	if gen.terrain_at(t) != "land" or is_blocked(t):
		return false
	if player != null and tile_center(t).distance_to(player.position) < 8.0:
		return false
	return true


# --- Construções ----------------------------------------------------------------

func add_structure(type: String, t: Vector2i, rot: int) -> void:
	_spawn_structure(type, t, rot, [])
	EventBus.notification.emit("Construído: %s." % ItemDB.item_name(type) if ItemDB.has_item(type) else "Construído.")


func _spawn_structure(type: String, t: Vector2i, rot: int, items: Array) -> Structure:
	var st := Structure.new()
	add_child(st)
	st.setup(type, t, self, rot, items)
	structures[t] = st
	return st


## Remove a construção mais próxima de "from" e devolve o item (conteúdo do baú vai para a bolsa).
func demolish_nearest(from: Vector2) -> bool:
	var best: Structure = null
	var best_d: float = 26.0
	for t in structures:
		var st: Structure = structures[t]
		var d := st.position.distance_to(from)
		if d <= best_d:
			best_d = d
			best = st
	if best == null:
		return false
	var refund: String = STRUCTURE_ITEMS.get(best.type, best.type)
	var items: Array = [{"id": refund, "count": 1}]
	if best.inventory != null:
		for s in best.inventory.slots:
			if s != null:
				items.append({"id": s["id"], "count": s["count"]})
	structures.erase(best.tile)
	best.queue_free()
	spawn_bag(best.position, items)
	EventBus.notification.emit("Construção removida.")
	return true


func stations_near(p: Vector2) -> Array:
	var out: Array = []
	for t in structures:
		var st: Structure = structures[t]
		if (st.type == "campfire" or st.type == "workbench") and st.position.distance_to(p) <= STATION_RANGE:
			out.append(st.type)
	return out


# --- Recursos, drops e bolsas ---------------------------------------------------

func on_resource_depleted(node: ResourceNode, drops: Array) -> void:
	_removed[_key(node.tile)] = true
	resources.erase(node.tile)
	node.queue_free()
	for d in drops:
		grant_to_player(str(d["id"]), int(d["count"]), node.position)
	player.stats.add_xp(2)


## Entrega itens ao jogador; o que não couber vai para uma bolsa no chão.
func grant_to_player(item_id: String, count: int, pos: Vector2) -> void:
	var left: int = player.inventory.add(item_id, count)
	var given := count - left
	if given > 0:
		EventBus.notification.emit("+%d %s" % [given, ItemDB.item_name(item_id)])
	if left > 0:
		spawn_bag(pos, [{"id": item_id, "count": left}])


func spawn_bag(pos: Vector2, items: Array) -> DeathBag:
	var bag := DeathBag.new()
	add_child(bag)
	bag.setup(self, pos, items)
	bags.append(bag)
	return bag


func remove_bag(bag: DeathBag) -> void:
	bags.erase(bag)
	bag.queue_free()


# --- Consultas para UI ----------------------------------------------------------

func biome_name_at(p: Vector2) -> String:
	var b := gen.biome_at(world_to_tile(p))
	return str(gen.biome_info(b).get("name", b))


func _ground_color(t: Vector2i) -> Color:
	var terrain := gen.terrain_at(t)
	if terrain == "water":
		return Color("#1e5a8a")
	if terrain == "sand":
		return Color("#e6d49a")
	var base := Color(str(gen.biome_info(gen.biome_at(t)).get("ground", "#3d7a3a")))
	var speck := gen.hash01(t, 3)
	if speck > 0.88:
		return base.darkened(0.12)
	if speck < 0.05:
		return base.lightened(0.08)
	return base


func _draw() -> void:
	if player == null or gen == null:
		return
	var half := Vector2(260, 150)
	var t_min := world_to_tile(player.position - half)
	var t_max := world_to_tile(player.position + half)
	for ty in range(t_min.y, t_max.y + 1):
		for tx in range(t_min.x, t_max.x + 1):
			var t := Vector2i(tx, ty)
			draw_rect(Rect2(Vector2(t * TILE), Vector2(TILE, TILE)), _ground_color(t))
	if placement.active:
		var col := Color(0.2, 1.0, 0.2, 0.35) if placement.preview_valid else Color(1.0, 0.2, 0.2, 0.35)
		draw_rect(Rect2(Vector2(placement.preview_tile * TILE), Vector2(TILE, TILE)), col)


# --- Persistência ---------------------------------------------------------------

func build_save() -> Dictionary:
	var removed_keys: Array = _removed.keys()
	var structs: Array = []
	for t in structures:
		structs.append(structures[t].to_dict())
	var bag_data: Array = []
	for b in bags:
		if is_instance_valid(b):
			bag_data.append(b.to_dict())
	return {
		"version": GameManager.SAVE_VERSION,
		"seed": world_seed,
		"player": player.to_dict(),
		"time": TimeManager.to_dict(),
		"removed": removed_keys,
		"structures": structs,
		"bags": bag_data,
	}
