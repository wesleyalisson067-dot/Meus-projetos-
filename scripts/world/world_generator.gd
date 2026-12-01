class_name WorldGenerator
extends RefCounted
## Geração procedural determinística: a mesma seed sempre produz o mesmo mundo.
## Terreno e biomas vêm de ruído; recursos são sorteados por hash da posição
## (também determinístico), usando as tabelas de data/biomes.json.

const BIOMES_PATH := "res://data/biomes.json"

var seed_value: int = 0
var biomes: Dictionary = {}
var _height := FastNoiseLite.new()
var _temp := FastNoiseLite.new()
var _moist := FastNoiseLite.new()
var _mystic := FastNoiseLite.new()


func _init(p_seed: int) -> void:
	seed_value = p_seed
	var b: Variant = DataLoader.read_json(BIOMES_PATH)
	if b is Dictionary:
		biomes = b
	_configure(_height, p_seed, 0.02)
	_configure(_temp, p_seed + 101, 0.01)
	_configure(_moist, p_seed + 202, 0.016)
	_configure(_mystic, p_seed + 303, 0.03)


func _configure(n: FastNoiseLite, s: int, freq: float) -> void:
	n.seed = s
	n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	n.frequency = freq
	n.fractal_octaves = 3


## "water", "sand" ou "land".
func terrain_at(t: Vector2i) -> String:
	var h: float = _height.get_noise_2d(t.x, t.y)
	if h < -0.38:
		return "water"
	if h < -0.3:
		return "sand"
	return "land"


func biome_at(t: Vector2i) -> String:
	var temp: float = _temp.get_noise_2d(t.x, t.y)
	var moist: float = _moist.get_noise_2d(t.x, t.y)
	var myst: float = _mystic.get_noise_2d(t.x, t.y)
	if myst > 0.6:
		return "mystic"
	if temp > 0.6 and moist > -0.1:
		return "volcanic"
	if temp > 0.35 and moist < -0.1:
		return "desert"
	if temp < -0.4:
		return "frozen"
	if moist > 0.35:
		return "dark_forest"
	if moist < -0.3:
		return "field"
	return "forest"


func is_walkable(t: Vector2i) -> bool:
	return terrain_at(t) != "water"


func biome_info(biome: String) -> Dictionary:
	var v: Variant = biomes.get(biome, {})
	return v if v is Dictionary else {}


## Hash determinístico da posição -> valor em [0, 1].
func hash01(t: Vector2i, salt: int) -> float:
	var h: int = seed_value ^ (t.x * 374761393) ^ (t.y * 668265263) ^ (salt * 1442695041)
	h = (h ^ (h >> 13)) * 1274126177
	h = h ^ (h >> 16)
	return float(h & 0xFFFF) / 65535.0


## Tipo de recurso que nasce no tile ("" se nenhum).
func resource_at(t: Vector2i, biome: String) -> String:
	if terrain_at(t) != "land":
		return ""
	var table: Dictionary = biome_info(biome).get("resources", {})
	var roll := hash01(t, 7)
	var acc := 0.0
	for kind in table:
		acc += float(table[kind])
		if roll < acc:
			return str(kind)
	return ""


## Procura um ponto de spawn seguro: bioma inicial, terreno firme e sem recursos ao redor.
func find_spawn() -> Vector2i:
	for radius in range(0, 400, 2):
		for dy in range(-radius, radius + 1, 2):
			for dx in range(-radius, radius + 1, 2):
				if absi(dx) != radius and absi(dy) != radius:
					continue
				var c := Vector2i(dx, dy)
				if _is_safe_spawn(c):
					return c
	return Vector2i.ZERO


func _is_safe_spawn(c: Vector2i) -> bool:
	var biome := biome_at(c)
	if biome != "forest" and biome != "field":
		return false
	for oy in range(-2, 3):
		for ox in range(-2, 3):
			if terrain_at(c + Vector2i(ox, oy)) != "land":
				return false
	for oy in range(-1, 2):
		for ox in range(-1, 2):
			var t := c + Vector2i(ox, oy)
			if resource_at(t, biome_at(t)) != "":
				return false
	return true
