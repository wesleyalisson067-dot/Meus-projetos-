class_name PlayerStats
extends Node
## Vida, fome, sede, energia, XP, nível e atributos do jogador.
## Taxas e valores vêm de data/config.json.

signal died

var max_health: float = 100.0
var health: float = 100.0
var max_hunger: float = 100.0
var hunger: float = 100.0
var thirst: float = 100.0
var max_energy: float = 100.0
var energy: float = 100.0
var level: int = 1
var xp: int = 0
var points: int = 0
var attributes: Dictionary = {"vitality": 1, "strength": 1, "agility": 1, "resistance": 1, "energy": 1, "arcane": 1}

var _base_health: float = 100.0
var _hunger_rate: float = 0.02
var _thirst_rate: float = 0.03
var _starve_dps: float = 0.5
var _energy_regen: float = 8.0
var _energy_delay_total: float = 0.8
var _energy_delay: float = 0.0
var _vitality_bonus: float = 10.0
var _dead: bool = false


func _ready() -> void:
	_base_health = float(GameManager.cfg("player", "max_health", 100))
	_hunger_rate = float(GameManager.cfg("survival", "hunger_per_second", 0.02))
	_thirst_rate = float(GameManager.cfg("survival", "thirst_per_second", 0.03))
	_starve_dps = float(GameManager.cfg("survival", "starvation_damage_per_second", 0.5))
	_energy_regen = float(GameManager.cfg("player", "energy_regen_per_second", 8))
	_energy_delay_total = float(GameManager.cfg("player", "energy_regen_delay", 0.8))
	_vitality_bonus = float(GameManager.cfg("survival", "vitality_health_bonus", 10))
	recalc_max()
	health = max_health


func _process(delta: float) -> void:
	if _dead:
		return
	hunger = maxf(0.0, hunger - _hunger_rate * delta)
	thirst = maxf(0.0, thirst - _thirst_rate * delta)
	_energy_delay = maxf(0.0, _energy_delay - delta)
	if _energy_delay <= 0.0:
		var regen := _energy_regen * (0.5 if hunger < 20.0 else 1.0)
		energy = minf(max_energy, energy + regen * delta)
	if hunger <= 0.0 or thirst <= 0.0:
		_apply_damage(_starve_dps * delta)


func spend_energy(amount: float) -> void:
	energy = maxf(0.0, energy - amount)
	_energy_delay = _energy_delay_total


## Dano recebido, reduzido pela Resistência.
func take_damage(amount: float) -> void:
	var resistance := float(attributes["resistance"])
	var mitigated := amount * (1.0 - minf(0.5, (resistance - 1.0) * 0.02))
	_apply_damage(mitigated)


func _apply_damage(amount: float) -> void:
	if _dead:
		return
	health = maxf(0.0, health - amount)
	if health <= 0.0:
		_dead = true
		died.emit()


func restore(hunger_gain: float, thirst_gain: float, energy_gain: float, health_gain: float) -> void:
	hunger = minf(max_hunger, hunger + hunger_gain)
	thirst = minf(max_hunger, thirst + thirst_gain)
	energy = minf(max_energy, energy + energy_gain)
	health = minf(max_health, health + health_gain)


## Descanso na cama: recupera energia e parte da vida.
func rest() -> void:
	energy = max_energy
	health = minf(max_health, health + max_health * 0.2)


func respawn_reset() -> void:
	_dead = false
	health = max_health
	hunger = max_hunger * 0.5
	thirst = max_hunger * 0.5
	energy = max_energy * 0.5


func attack_multiplier() -> float:
	return 1.0 + (int(attributes["strength"]) - 1) * 0.08


func xp_to_next() -> int:
	return 50 * level


func add_xp(amount: int) -> void:
	xp += amount
	EventBus.xp_gained.emit(amount)
	while xp >= xp_to_next():
		xp -= xp_to_next()
		level += 1
		points += 2
		recalc_max()
		EventBus.level_up.emit(level)
		EventBus.notification.emit("Nível %d!" % level)


func spend_point(attr: String) -> bool:
	if points <= 0 or not attributes.has(attr):
		return false
	attributes[attr] = int(attributes[attr]) + 1
	points -= 1
	recalc_max()
	return true


func recalc_max() -> void:
	max_health = _base_health + (int(attributes["vitality"]) - 1) * _vitality_bonus
	health = minf(health, max_health)


func to_dict() -> Dictionary:
	return {
		"health": health, "hunger": hunger, "thirst": thirst, "energy": energy,
		"level": level, "xp": xp, "points": points, "attributes": attributes,
	}


func from_dict(d: Dictionary) -> void:
	health = float(d.get("health", max_health))
	hunger = float(d.get("hunger", max_hunger))
	thirst = float(d.get("thirst", max_hunger))
	energy = float(d.get("energy", max_energy))
	level = int(d.get("level", 1))
	xp = int(d.get("xp", 0))
	points = int(d.get("points", 0))
	var attrs: Variant = d.get("attributes", {})
	if attrs is Dictionary:
		for k in attrs:
			attributes[str(k)] = int(attrs[k])
	_dead = false
	recalc_max()
