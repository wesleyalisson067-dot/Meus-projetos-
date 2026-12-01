extends Node
## Relógio do jogo (autoload TimeManager).
## Dia dura day_seconds (12 horas virtuais, 06h-18h) e noite night_seconds (18h-06h).
## Ambos vêm de data/config.json.

var day_seconds: float = 900.0
var night_seconds: float = 480.0
var elapsed: float = 0.0      # segundos desde o início do ciclo (0 = 06h da manhã)
var day_count: int = 1
var _was_night: bool = false


func _ready() -> void:
	day_seconds = float(GameManager.cfg("time", "day_seconds", 900.0))
	night_seconds = float(GameManager.cfg("time", "night_seconds", 480.0))


func reset() -> void:
	elapsed = 0.0
	day_count = 1
	_was_night = false


func _process(delta: float) -> void:
	if not GameManager.is_playing or get_tree().paused:
		return
	elapsed += delta
	var cycle := day_seconds + night_seconds
	if elapsed >= cycle:
		elapsed -= cycle
		day_count += 1
	var night_now := is_night()
	if night_now != _was_night:
		_was_night = night_now
		if night_now:
			EventBus.night_started.emit(day_count)
		else:
			EventBus.day_started.emit(day_count)


func is_night() -> bool:
	return elapsed >= day_seconds


## Hora do dia em formato 0-24.
func get_hour() -> float:
	if is_night():
		return fmod(18.0 + (elapsed - day_seconds) / night_seconds * 12.0, 24.0)
	return 6.0 + elapsed / day_seconds * 12.0


## Luminosidade 0..1 com transições suaves no amanhecer e anoitecer.
func daylight() -> float:
	var h := get_hour()
	if h >= 7.0 and h <= 17.0:
		return 1.0
	if h > 17.0 and h < 19.0:
		return lerpf(1.0, 0.35, (h - 17.0) / 2.0)
	if h >= 19.0 or h < 5.0:
		return 0.35
	return lerpf(0.35, 1.0, (h - 5.0) / 2.0)


func to_dict() -> Dictionary:
	return {"elapsed": elapsed, "day": day_count}


func from_dict(d: Dictionary) -> void:
	elapsed = float(d.get("elapsed", 0.0))
	day_count = int(d.get("day", 1))
	_was_night = is_night()
