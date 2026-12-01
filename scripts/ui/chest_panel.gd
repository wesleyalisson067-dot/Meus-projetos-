class_name ChestPanel
extends Control
## Painel de baú: clique em um item para transferir entre o baú e o inventário do jogador.

signal close_requested

var player: Player = null
var chest: Structure = null
var _chest_buttons: Array = []
var _player_buttons: Array = []
var _title: Label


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

	_title = Label.new()
	_title.text = "Baú"
	box.add_child(_title)

	var columns := HBoxContainer.new()
	box.add_child(columns)

	var left_box := VBoxContainer.new()
	left_box.add_child(_caption("Baú"))
	var chest_grid := GridContainer.new()
	chest_grid.columns = 3
	left_box.add_child(chest_grid)
	columns.add_child(left_box)
	for i in 12:
		var b := Button.new()
		b.custom_minimum_size = Vector2(70, 26)
		b.pressed.connect(_on_chest_slot.bind(i))
		chest_grid.add_child(b)
		_chest_buttons.append(b)

	var right_box := VBoxContainer.new()
	right_box.add_child(_caption("Você"))
	var player_grid := GridContainer.new()
	player_grid.columns = 4
	right_box.add_child(player_grid)
	columns.add_child(right_box)
	for i in player.inventory.size:
		var b := Button.new()
		b.custom_minimum_size = Vector2(70, 26)
		b.pressed.connect(_on_player_slot.bind(i))
		player_grid.add_child(b)
		_player_buttons.append(b)

	var close := Button.new()
	close.text = "Fechar"
	close.pressed.connect(func() -> void: close_requested.emit())
	box.add_child(close)

	EventBus.inventory_changed.connect(_on_inventory_changed)


func _caption(text: String) -> Label:
	var l := Label.new()
	l.text = text
	return l


func open(p_chest: Node) -> void:
	chest = p_chest as Structure
	refresh()


func _on_inventory_changed() -> void:
	if visible:
		refresh()


func refresh() -> void:
	if chest == null or chest.inventory == null:
		return
	for i in _chest_buttons.size():
		_fill_button(_chest_buttons[i], chest.inventory.slots[i])
	for i in _player_buttons.size():
		_fill_button(_player_buttons[i], player.inventory.slots[i])


func _fill_button(b: Button, s: Variant) -> void:
	if s == null:
		b.text = "-"
	else:
		b.text = "%s x%d" % [ItemDB.item_name(str(s["id"])), int(s["count"])]


func _on_chest_slot(index: int) -> void:
	_move(chest.inventory, index, player.inventory)


func _on_player_slot(index: int) -> void:
	_move(player.inventory, index, chest.inventory)


## Move o stack inteiro (ferramentas são movidas sem perder durabilidade).
func _move(src: Inventory, index: int, dst: Inventory) -> void:
	var s: Variant = src.slots[index]
	if s == null:
		return
	if s.has("dur"):
		for j in dst.size:
			if dst.slots[j] == null:
				dst.slots[j] = s
				src.slots[index] = null
				src.changed.emit()
				dst.changed.emit()
				refresh()
				return
		EventBus.notification.emit("Sem espaço no destino.")
		return
	var count: int = int(s["count"])
	var left: int = dst.add(str(s["id"]), count)
	src.remove_at(index, count - left)
	if left > 0:
		EventBus.notification.emit("Sem espaço no destino.")
	refresh()
