extends Node
## Estado global (autoload GameManager): configuração, seed atual e mapa de controles.

const SAVE_VERSION := 1
const CONFIG_PATH := "res://data/config.json"

var config: Dictionary = {}
var world_seed: int = 0
var is_playing: bool = false


func _ready() -> void:
	var loaded: Variant = DataLoader.read_json(CONFIG_PATH)
	if loaded is Dictionary:
		config = loaded
	_setup_input_map()


## Lê um valor de config.json (seção, chave), com fallback.
func cfg(section: String, key: String, fallback: Variant = 0.0) -> Variant:
	var sec: Variant = config.get(section, {})
	if sec is Dictionary and sec.has(key):
		return sec[key]
	return fallback


func _setup_input_map() -> void:
	var keys := {
		"move_up": [KEY_W],
		"move_down": [KEY_S],
		"move_left": [KEY_A],
		"move_right": [KEY_D],
		"sprint": [KEY_SHIFT],
		"interact": [KEY_E],
		"dodge": [KEY_SPACE],
		"inventory": [KEY_TAB],
		"rotate": [KEY_R],
		"demolish": [KEY_X],
		"pause": [KEY_ESCAPE],
		"slot_1": [KEY_1],
		"slot_2": [KEY_2],
		"slot_3": [KEY_3],
		"slot_4": [KEY_4],
		"slot_5": [KEY_5],
	}
	for action in keys:
		_ensure_action(action)
		for key in keys[action]:
			var ev := InputEventKey.new()
			ev.physical_keycode = key
			InputMap.action_add_event(action, ev)

	_ensure_action("attack")
	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	InputMap.action_add_event("attack", click)

	_ensure_action("secondary")
	var rclick := InputEventMouseButton.new()
	rclick.button_index = MOUSE_BUTTON_RIGHT
	InputMap.action_add_event("secondary", rclick)


func _ensure_action(action: String) -> void:
	if not InputMap.has_action(action):
		InputMap.add_action(action, 0.5)
