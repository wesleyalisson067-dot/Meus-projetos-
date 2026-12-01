class_name Player
extends Node2D
## Jogador: movimento em 8 direções com colisão por tiles, corrida, esquiva,
## combate com ferramentas/armas, interação, colocação de construções e morte com bolsa.

const BODY_SIZE := Vector2(10, 6)
const SLOT_COUNT := 5

signal died

var world: GameWorld = null
var stats: PlayerStats = null
var inventory: Inventory = null
var selected_slot: int = 0
var facing: Vector2 = Vector2.DOWN
var respawn_point: Vector2 = Vector2.ZERO
var is_dead: bool = false
var is_dodging: bool = false

var _speed: float = 70.0
var _sprint_mult: float = 1.6
var _sprint_cost: float = 12.0
var _dodge_cost: float = 25.0
var _dodge_speed: float = 220.0
var _dodge_duration: float = 0.2
var _dodge_iframes: float = 0.35
var _dodge_timer: float = 0.0
var _dodge_dir: Vector2 = Vector2.ZERO
var _attack_cd: float = 0.0
var _attack_anim: float = 0.0
var _iframes: float = 0.0
var _hurt_flash: float = 0.0
var _respawn_timer: float = 0.0
var _respawn_delay: float = 2.5
var _walk_phase: float = 0.0
var _camera: Camera2D = null


func setup(p_world: GameWorld) -> void:
	world = p_world
	_speed = float(GameManager.cfg("player", "speed", 70))
	_sprint_mult = float(GameManager.cfg("player", "sprint_multiplier", 1.6))
	_sprint_cost = float(GameManager.cfg("player", "sprint_energy_per_second", 12))
	_dodge_cost = float(GameManager.cfg("player", "dodge_energy_cost", 25))
	_dodge_speed = float(GameManager.cfg("player", "dodge_distance", 220))
	_dodge_duration = float(GameManager.cfg("player", "dodge_time", 0.2))
	_dodge_iframes = float(GameManager.cfg("player", "dodge_iframes", 0.35))
	_respawn_delay = float(GameManager.cfg("player", "respawn_delay", 2.5))

	stats = PlayerStats.new()
	add_child(stats)
	stats.died.connect(_die)

	inventory = Inventory.new(20)
	inventory.changed.connect(func() -> void: EventBus.inventory_changed.emit())

	_camera = Camera2D.new()
	_camera.position_smoothing_enabled = true
	_camera.position_smoothing_speed = 6.0
	add_child(_camera)
	_camera.make_current()

	add_to_group("player")
	z_index = 5


func place_at(p: Vector2) -> void:
	position = p
	respawn_point = p


func set_respawn(p: Vector2) -> void:
	respawn_point = p


func held_id() -> String:
	var s: Variant = inventory.slots[selected_slot]
	return "" if s == null else str(s["id"])


# --- Loop ------------------------------------------------------------------------

func _physics_process(delta: float) -> void:
	if world == null:
		return
	_attack_cd = maxf(0.0, _attack_cd - delta)
	_attack_anim = maxf(0.0, _attack_anim - delta)
	_iframes = maxf(0.0, _iframes - delta)
	_hurt_flash = maxf(0.0, _hurt_flash - delta)

	if is_dead:
		_respawn_timer -= delta
		if _respawn_timer <= 0.0:
			_respawn()
		queue_redraw()
		return

	var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	if dir != Vector2.ZERO:
		dir = dir.normalized()
		facing = dir

	if is_dodging:
		_dodge_timer -= delta
		_move_by(_dodge_dir * _dodge_speed * delta)
		if _dodge_timer <= 0.0:
			is_dodging = false
	elif Input.is_action_just_pressed("dodge") and stats.energy >= _dodge_cost:
		_start_dodge()
	else:
		_walk(dir, delta)

	modulate.a = 0.5 if is_dodging else 1.0
	_walk_phase += delta * 10.0 if dir != Vector2.ZERO else 0.0
	queue_redraw()


func _walk(dir: Vector2, delta: float) -> void:
	if dir == Vector2.ZERO:
		return
	var sprint := Input.is_action_pressed("sprint") and stats.energy > 0.0
	var speed := _speed * (_sprint_mult if sprint else 1.0)
	if sprint:
		stats.spend_energy(_sprint_cost * delta)
	_move_by(dir * speed * delta)


func _start_dodge() -> void:
	stats.spend_energy(_dodge_cost)
	is_dodging = true
	_dodge_timer = _dodge_duration
	_dodge_dir = facing
	_iframes = _dodge_iframes


## Move eixo a eixo (permite deslizar pelas paredes) checando tiles bloqueados.
func _move_by(motion: Vector2) -> void:
	if motion.x != 0.0:
		var nx := position.x + motion.x
		if world.is_free_box(Vector2(nx, position.y), BODY_SIZE):
			position.x = nx
	if motion.y != 0.0:
		var ny := position.y + motion.y
		if world.is_free_box(Vector2(position.x, ny), BODY_SIZE):
			position.y = ny


# --- Entrada ---------------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if world == null or is_dead:
		return
	if event.is_action_pressed("attack"):
		_on_attack_pressed()
	elif event.is_action_pressed("secondary"):
		use_slot(selected_slot)
	elif event.is_action_pressed("interact"):
		_interact()
	elif event.is_action_pressed("demolish"):
		if not world.demolish_nearest(position):
			EventBus.notification.emit("Nada para remover por aqui.")
	elif event.is_action_pressed("rotate"):
		world.placement.rotate()
	else:
		for i in SLOT_COUNT:
			if event.is_action_pressed("slot_%d" % (i + 1)):
				selected_slot = i
				EventBus.inventory_changed.emit()
				break


func _on_attack_pressed() -> void:
	if world.placement.active and held_id() != "" and ItemDB.is_placeable(held_id()):
		world.placement.try_place(world, self)
		return
	if _attack_cd > 0.0:
		return
	_attack()


func _attack() -> void:
	var damage: float = float(GameManager.cfg("player", "base_damage", 2))
	var reach: float = float(GameManager.cfg("player", "attack_range", 22))
	var cooldown: float = float(GameManager.cfg("player", "attack_cooldown", 0.4))
	var tool_type := ""
	var def := ItemDB.get_item(held_id())
	if def.has("tool"):
		var t: Dictionary = def["tool"]
		tool_type = str(t.get("type", ""))
		damage = float(t.get("damage", damage))
		cooldown = cooldown / maxf(0.1, float(t.get("speed", 1.0)))
	elif def.has("weapon"):
		var w: Dictionary = def["weapon"]
		damage = float(w.get("damage", damage))
		reach = float(w.get("range", reach))
		cooldown = float(w.get("cooldown", cooldown))

	damage *= stats.attack_multiplier()
	_attack_cd = cooldown
	_attack_anim = 0.15

	var target: Variant = _find_target(reach)
	if target == null:
		return
	var res: Dictionary = target.receive_hit({"damage": damage, "tool": tool_type, "source_pos": global_position})
	if not bool(res.get("ok", false)):
		EventBus.notification.emit(str(res.get("message", "")))
		return
	if tool_type != "":
		inventory.damage_tool(selected_slot)


func _find_target(reach: float) -> Variant:
	var best: Variant = null
	var best_d: float = INF
	for n in get_tree().get_nodes_in_group("targets"):
		if not (n is Node2D) or not n.has_method("receive_hit"):
			continue
		var to: Vector2 = n.global_position - global_position
		var d := to.length()
		if d > reach + 6.0:
			continue
		if d > 4.0 and to.normalized().dot(facing) < 0.25:
			continue
		if d < best_d:
			best_d = d
			best = n
	return best


func _interact() -> void:
	var best: Variant = null
	var best_d: float = float(GameManager.cfg("player", "interact_range", 26))
	for n in get_tree().get_nodes_in_group("interactables"):
		var d: float = n.global_position.distance_to(global_position)
		if d <= best_d:
			best_d = d
			best = n
	if best == null:
		EventBus.notification.emit("Nada para interagir por aqui.")
		return
	best.interact(self)


## Usa o item do slot (consumíveis). Retorna true se algo foi consumido.
func use_slot(index: int) -> bool:
	var s: Variant = inventory.slots[index]
	if s == null:
		return false
	var def := ItemDB.get_item(str(s["id"]))
	if not def.has("food"):
		EventBus.notification.emit("%s não pode ser usado assim." % ItemDB.item_name(str(s["id"])))
		return false
	var f: Dictionary = def["food"]
	stats.restore(float(f.get("hunger", 0)), float(f.get("thirst", 0)), float(f.get("energy", 0)), float(f.get("health", 0)))
	inventory.remove_at(index, 1)
	EventBus.notification.emit("Usou %s." % str(def.get("name", "")))
	return true


# --- Dano, morte e respawn ------------------------------------------------------

## Chamado por criaturas. "from_pos" é a origem do golpe (usada no empurrão).
func receive_hit(amount: float, from_pos: Vector2) -> void:
	if is_dead or is_dodging or _iframes > 0.0:
		return
	stats.take_damage(amount)
	_iframes = 0.35
	_hurt_flash = 0.2
	var push := (global_position - from_pos).normalized() * 6.0
	_move_by(push)


func _is_loot_category(id: String) -> bool:
	var cat := str(ItemDB.get_item(id).get("category", ""))
	return cat == "resource" or cat == "food" or cat == "consumable" or cat == "material"


func _die() -> void:
	if is_dead:
		return
	is_dead = true
	is_dodging = false
	var loss_ratio := float(GameManager.cfg("player", "death_loss_ratio", 0.1))
	var lost: Array = []
	for i in inventory.size:
		var s: Variant = inventory.slots[i]
		if s == null or s.has("dur") or not _is_loot_category(str(s["id"])):
			continue
		var take: int = int(round(int(s["count"]) * loss_ratio))
		if take <= 0:
			continue
		lost.append(inventory.remove_at(i, take))
	if not lost.is_empty():
		world.spawn_bag(global_position, lost)
	_respawn_timer = _respawn_delay
	EventBus.player_died.emit()
	EventBus.notification.emit("Você morreu. Parte dos recursos ficou no local.")
	died.emit()


func _respawn() -> void:
	is_dead = false
	position = respawn_point
	stats.respawn_reset()
	_iframes = 1.0
	EventBus.player_respawned.emit()
	EventBus.notification.emit("Você voltou à vida.")


# --- Persistência ---------------------------------------------------------------

func to_dict() -> Dictionary:
	return {
		"x": position.x, "y": position.y,
		"rx": respawn_point.x, "ry": respawn_point.y,
		"stats": stats.to_dict(),
		"inventory": inventory.to_array(),
		"selected": selected_slot,
	}


func from_dict(d: Dictionary) -> void:
	position = Vector2(float(d.get("x", 0.0)), float(d.get("y", 0.0)))
	respawn_point = Vector2(float(d.get("rx", position.x)), float(d.get("ry", position.y)))
	var st: Variant = d.get("stats", {})
	if st is Dictionary:
		stats.from_dict(st)
	inventory.from_array(d.get("inventory", []))
	selected_slot = clampi(int(d.get("selected", 0)), 0, SLOT_COUNT - 1)


# --- Desenho (placeholder pixel art) --------------------------------------------

func _draw() -> void:
	var body := Color("#3b5bdb")
	if _hurt_flash > 0.0:
		body = body.lerp(Color.RED, 0.6)
	if is_dead:
		body = body.darkened(0.5)
	var leg := sin(_walk_phase) * 2.0
	draw_circle(Vector2(0, 7), 5.0, Color(0, 0, 0, 0.25))
	draw_rect(Rect2(-4, 4 + leg * 0.3, 3, 4), Color("#263238"))
	draw_rect(Rect2(1, 4 - leg * 0.3, 3, 4), Color("#263238"))
	draw_rect(Rect2(-4, -4, 8, 9), body)
	draw_circle(Vector2(0, -6), 4.0, Color("#f1c27d"))
	draw_rect(Rect2(-4, -10, 8, 3), Color("#5d4037"))
	var eye := facing * 1.0
	draw_circle(Vector2(-1.5, -6) + eye, 0.8, Color.BLACK)
	draw_circle(Vector2(1.5, -6) + eye, 0.8, Color.BLACK)

	var held := held_id()
	if held != "" and not is_dead:
		var c := ItemDB.color_of(held)
		var reach := 10.0 if _attack_anim > 0.0 else 7.0
		draw_line(facing * 3.0, facing * reach, c, 2.0)
