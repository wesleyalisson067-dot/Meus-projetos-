class_name InventoryPanel
extends Control
## Painel de inventário (Tab).
## Clique esquerdo: consome comida ou troca o item com o slot de atalho selecionado (1-5).
## Clique direito: descarta 1 unidade no chão. Botões: Organizar, Fabricar, Fechar.

signal craft_requested
signal close_requested

var player: Player = null
var _slot_buttons: Array = []
var _hint: Label


func setup(p_player: Player) -> void:
	player = p_player
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

	var dim := ColorRect.new()
	dim.color = Color(0, 0, 0, 0.55)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(dim)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	center.add_child(panel)
	var box := VBoxContainer.new()
	panel.add_child(box)

	var title := Label.new()
	title.text = "Inventário"
	box.add_child(title)
	_hint = Label.new()
	_hint.text = "Esq: usar/trocar com o slot selecionado   Dir: descartar 1"
	box.add_child(_hint)

	var grid := GridContainer.new()
	grid.columns = 5
	box.add_child(grid)
	for i in player.inventory.size:
		var b := Button.new()
		b.custom_minimum_size = Vector2(72, 30)
		b.pressed.connect(_on_slot_pressed.bind(i))
		b.gui_input.connect(_on_slot_gui_input.bind(i))
		grid.add_child(b)
		_slot_buttons.append(b)

	var row := HBoxContainer.new()
	box.add_child(row)
	var organize := Button.new()
	organize.text = "Organizar"
	organize.pressed.connect(_on_organize)
	row.add_child(organize)
	var craft := Button.new()
	craft.text = "Fabricar"
	craft.pressed.connect(func() -> void: craft_requested.emit())
	row.add_child(craft)
	var close := Button.new()
	close.text = "Fechar"
	close.pressed.connect(func() -> void: close_requested.emit())
	row.add_child(close)

	EventBus.inventory_changed.connect(_on_inventory_changed)
	refresh()


func _on_inventory_changed() -> void:
	if visible:
		refresh()


func refresh() -> void:
	if player == null:
		return
	for i in _slot_buttons.size():
		var b: Button = _slot_buttons[i]
		var s: Variant = player.inventory.slots[i]
		var key := "%d" % (i + 1) if i < 5 else ""
		var marker := "*" if i == player.selected_slot else ""
		if s == null:
			b.text = "%s%s -" % [marker, key]
		else:
			var extra := " (%d)" % int(s["dur"]) if s.has("dur") else ""
			b.text = "%s%s %s x%d%s" % [marker, key, ItemDB.item_name(str(s["id"])), int(s["count"]), extra]


func _on_slot_pressed(index: int) -> void:
	var s: Variant = player.inventory.slots[index]
	if s == null:
		return
	if ItemDB.get_item(str(s["id"])).has("food"):
		player.use_slot(index)
	elif index < 5:
		player.selected_slot = index
		EventBus.inventory_changed.emit()
	else:
		player.inventory.swap(index, player.selected_slot)
	refresh()


func _on_slot_gui_input(event: InputEvent, index: int) -> void:
	var mb := event as InputEventMouseButton
	if mb != null and mb.pressed and mb.button_index == MOUSE_BUTTON_RIGHT:
		_drop_one(index)


func _drop_one(index: int) -> void:
	var removed: Dictionary = player.inventory.remove_at(index, 1)
	if removed.is_empty():
		return
	player.world.spawn_bag(player.position + player.facing * 10.0, [removed])
	EventBus.notification.emit("Item descartado no chão.")
	refresh()


func _on_organize() -> void:
	player.inventory.organize()
	refresh()
