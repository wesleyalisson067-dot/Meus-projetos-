class_name Creature
extends Node2D
## Criatura com máquina de estados: IDLE, WANDER, INVESTIGATE, CHASE, ATTACK, FLEE, RETURN, HURT, DEAD.
## Comportamento por tipo: passive (foge), neutral (ataca quando provocada), aggressive (persegue).
## Definições vêm de data/creatures.json.

enum State { IDLE, WANDER, INVESTIGATE, CHASE, ATTACK, FLEE, RETURN, HURT, DEAD }

const BODY := Vector2(8, 5)

var kind: String = ""
var display_name: String = ""
var behavior: String = "passive"
var max_hp: float = 10.0
var hp: float = 10.0
var damage: float = 2.0
var defense: float = 0.0
var move_speed: float = 30.0
var detect_range: float = 50.0
var chase_range: float = 100.0
var attack_range: float = 10.0
var attack_cooldown: float = 1.0
var xp: int = 3
var drops: Array = []
var color: Color = Color.WHITE
var body_size: float = 6.0
var world: GameWorld = null
var home: Vector2 = Vector2.ZERO
var state: int = State.IDLE

var _rng := RandomNumberGenerator.new()
var _timer: float = 1.0
var _target: Vector2 = Vector2.ZERO
var _attack_timer: float = 0.0
var _hurt_timer: float = 0.0
var _after_hurt: int = State.FLEE
var _provoked: bool = false
var _last_seen: Vector2 = Vector2.ZERO
var _flash: float = 0.0


func setup(p_kind: String, def: Dictionary, pos: Vector2, p_world: GameWorld, safe_zone: bool) -> void:
	kind = p_kind
	world = p_world
	display_name = str(def.get("name", kind))
	behavior = str(def.get("behavior", "passive"))
	if safe_zone and behavior != "passive":
		behavior = "passive"  # nada hostil perto do spawn inicial
	max_hp = float(def.get("hp", 10))
	hp = max_hp
	damage = float(def.get("damage", 2))
	defense = float(def.get("defense", 0))
	move_speed = float(def.get("speed", 30))
	detect_range = float(def.get("detect", 50))
	chase_range = float(def.get("chase", 100))
	attack_range = float(def.get("attack_range", 10))
	attack_cooldown = float(def.get("attack_cd", 1.0))
	xp = int(def.get("xp", 3))
	drops = def.get("drops", [])
	color = Color(str(def.get("color", "#ffffff")))
	body_size = float(def.get("size", 6))
	position = pos
	home = pos
	_rng.randomize()
	_timer = _rng.randf_range(0.5, 2.0)
	add_to_group("targets")
	add_to_group("creatures")
	queue_redraw()


func _physics_process(delta: float) -> void:
	if state == State.DEAD or world == null or world.player == null:
		return
	_attack_timer = maxf(0.0, _attack_timer - delta)
	_flash = maxf(0.0, _flash - delta)
	var player := world.player
	var dist := INF if player.is_dead else (player.position - position).length()

	match state:
		State.HURT:
			_hurt_timer -= delta
			if _hurt_timer <= 0.0:
				state = _after_hurt
				_timer = 2.0
		State.IDLE:
			_timer -= delta
			if not _sense(dist) and _timer <= 0.0:
				_target = home + Vector2(_rng.randf_range(-40.0, 40.0), _rng.randf_range(-40.0, 40.0))
				state = State.WANDER
				_timer = _rng.randf_range(2.0, 4.0)
		State.WANDER:
			if not _sense(dist):
				_step_towards(_target, move_speed * 0.5, delta)
				_timer -= delta
				if _timer <= 0.0 or position.distance_to(_target) < 1.0:
					state = State.IDLE
					_timer = _rng.randf_range(1.0, 3.0)
		State.FLEE:
			var away := position + (position - player.position).normalized() * 10.0
			_step_towards(away, move_speed * 1.2, delta)
			_timer -= delta
			if _timer <= 0.0 or dist > detect_range * 2.0:
				state = State.RETURN
		State.CHASE:
			if dist > chase_range:
				_last_seen = player.position
				state = State.INVESTIGATE
				_timer = 3.0
			elif dist <= attack_range:
				state = State.ATTACK
			else:
				_step_towards(player.position, move_speed * 1.3, delta)
		State.ATTACK:
			if dist > attack_range * 1.5:
				state = State.CHASE
			elif _attack_timer <= 0.0:
				_attack_timer = attack_cooldown
				if damage > 0.0:
					player.receive_hit(damage, position)
		State.INVESTIGATE:
			_timer -= delta
			if not _sense(dist):
				_step_towards(_last_seen, move_speed, delta)
				if _timer <= 0.0 or position.distance_to(_last_seen) < 2.0:
					state = State.RETURN
		State.RETURN:
			if not _sense(dist):
				_step_towards(home, move_speed, delta)
				if position.distance_to(home) < 2.0:
					state = State.IDLE
					_timer = 2.0

	queue_redraw()


## Reage à presença do jogador. Retorna true se mudou de estado.
func _sense(dist: float) -> bool:
	match behavior:
		"aggressive":
			if dist <= detect_range:
				state = State.CHASE
				return true
		"neutral":
			if _provoked and dist <= chase_range:
				state = State.CHASE
				return true
		"passive":
			if dist <= detect_range:
				state = State.FLEE
				_timer = 2.5
				return true
	return false


func _step_towards(target: Vector2, spd: float, delta: float) -> void:
	var dir := target - position
	if dir.length() < 0.5:
		return
	_move_by(dir.normalized() * spd * delta)


func _move_by(motion: Vector2) -> void:
	if motion.x != 0.0:
		var nx := position.x + motion.x
		if world.is_free_box(Vector2(nx, position.y), BODY):
			position.x = nx
	if motion.y != 0.0:
		var ny := position.y + motion.y
		if world.is_free_box(Vector2(position.x, ny), BODY):
			position.y = ny


## info: {"damage": float, "tool": String, "source_pos": Vector2}
func receive_hit(info: Dictionary) -> Dictionary:
	if state == State.DEAD:
		return {"ok": false, "message": ""}
	var raw: float = float(info.get("damage", 1.0))
	hp -= maxf(1.0, raw - defense)
	_flash = 0.15
	if hp <= 0.0:
		_die()
		return {"ok": true, "message": ""}
	var from: Vector2 = info.get("source_pos", position)
	_move_by((position - from).normalized() * 3.0)
	if behavior == "neutral":
		_provoked = true
	_after_hurt = State.FLEE if behavior == "passive" else State.CHASE
	state = State.HURT
	_hurt_timer = 0.2
	return {"ok": true, "message": ""}


func _die() -> void:
	state = State.DEAD
	remove_from_group("targets")
	remove_from_group("creatures")
	for d in drops:
		if _rng.randf() <= float(d["chance"]):
			var n := _rng.randi_range(int(d["min"]), int(d["max"]))
			if n > 0:
				world.grant_to_player(str(d["item"]), n, position)
	if world.player != null:
		world.player.stats.add_xp(xp)
	EventBus.notification.emit("%s derrotado (+%d XP)." % [display_name, xp])
	queue_free()


func _draw() -> void:
	var body := color
	if _flash > 0.0:
		body = Color.WHITE
	draw_circle(Vector2(0, 3), body_size * 0.9, Color(0, 0, 0, 0.25))
	draw_circle(Vector2.ZERO, body_size, body)
	var eye_col := Color.RED if behavior == "aggressive" else Color.BLACK
	draw_circle(Vector2(-2, -1), 1.0, eye_col)
	draw_circle(Vector2(2, -1), 1.0, eye_col)
	if hp < max_hp and state != State.DEAD and max_hp > 0.0:
		draw_rect(Rect2(-6, -body_size - 4, 12, 2), Color(0, 0, 0, 0.6))
		draw_rect(Rect2(-6, -body_size - 4, 12.0 * hp / max_hp, 2), Color.RED)
