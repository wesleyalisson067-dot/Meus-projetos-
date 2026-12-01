class_name PauseMenu
extends Control
## Menu de pausa (Esc): continuar, inventário, salvar e voltar ao menu principal.

signal resume_requested
signal inventory_requested
signal save_requested
signal menu_requested


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	visible = false

	var dim := ColorRect.new()
	dim.color = Color(0, 0, 0, 0.6)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(dim)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel := PanelContainer.new()
	center.add_child(panel)
	var box := VBoxContainer.new()
	box.custom_minimum_size = Vector2(120, 0)
	panel.add_child(box)

	var title := Label.new()
	title.text = "PAUSA"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(title)
	_add_button(box, "Continuar", func() -> void: resume_requested.emit())
	_add_button(box, "Inventário", func() -> void: inventory_requested.emit())
	_add_button(box, "Salvar", func() -> void: save_requested.emit())
	_add_button(box, "Menu Principal", func() -> void: menu_requested.emit())


func _add_button(parent: Node, text: String, callback: Callable) -> void:
	var b := Button.new()
	b.text = text
	b.pressed.connect(callback)
	parent.add_child(b)
