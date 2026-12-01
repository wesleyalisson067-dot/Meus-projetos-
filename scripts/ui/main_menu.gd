class_name MainMenu
extends Control
## Menu principal: Novo Jogo (seed opcional), Continuar (se houver save) e Sair.

signal new_game_requested(seed_value: int)
signal continue_requested
signal quit_requested

var _continue_btn: Button
var _seed_edit: LineEdit


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

	var bg := ColorRect.new()
	bg.color = Color("#14202b")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var box := VBoxContainer.new()
	box.custom_minimum_size = Vector2(160, 0)
	center.add_child(box)

	var title := Label.new()
	title.text = "ASHEN WILD"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(title)
	var sub := Label.new()
	sub.text = "Sobreviva. Explore. Construa."
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(sub)

	_seed_edit = LineEdit.new()
	_seed_edit.placeholder_text = "Seed (opcional)"
	box.add_child(_seed_edit)

	var new_btn := Button.new()
	new_btn.text = "Novo Jogo"
	new_btn.pressed.connect(_on_new_pressed)
	box.add_child(new_btn)

	_continue_btn = Button.new()
	_continue_btn.text = "Continuar"
	_continue_btn.pressed.connect(func() -> void: continue_requested.emit())
	box.add_child(_continue_btn)

	var quit_btn := Button.new()
	quit_btn.text = "Sair"
	quit_btn.pressed.connect(func() -> void: quit_requested.emit())
	box.add_child(quit_btn)


func refresh(has_save: bool) -> void:
	if _continue_btn != null:
		_continue_btn.disabled = not has_save


func _on_new_pressed() -> void:
	var txt := _seed_edit.text.strip_edges()
	var seed_value: int
	if txt == "":
		seed_value = randi()
	elif txt.is_valid_int():
		seed_value = absi(txt.to_int())
	else:
		seed_value = absi(txt.hash())
	new_game_requested.emit(seed_value)
