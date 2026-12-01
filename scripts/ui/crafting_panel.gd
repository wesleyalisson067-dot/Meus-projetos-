class_name CraftingPanel
extends Control
## Painel de fabricação. Mostra receitas cuja estação está disponível:
## "hand" sempre; "campfire" e "workbench" quando a estrutura está por perto.

signal close_requested

var player: Player = null
var world: GameWorld = null
var station: String = "hand"
var _title: Label
var _list: VBoxContainer


func setup(p_player: Player, p_world: GameWorld) -> void:
	player = p_player
	world = p_world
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
	panel.custom_minimum_size = Vector2(260, 0)
	center.add_child(panel)
	var box := VBoxContainer.new()
	panel.add_child(box)

	_title = Label.new()
	box.add_child(_title)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(240, 140)
	box.add_child(scroll)
	_list = VBoxContainer.new()
	_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(_list)

	var close := Button.new()
	close.text = "Fechar"
	close.pressed.connect(func() -> void: close_requested.emit())
	box.add_child(close)

	EventBus.inventory_changed.connect(_on_inventory_changed)


func open(p_station: String) -> void:
	station = p_station
	refresh()


func _on_inventory_changed() -> void:
	if visible:
		refresh()


func refresh() -> void:
	if player == null:
		return
	var stations: Array = ["hand"]
	if station != "hand":
		stations.append(station)
	for s in world.stations_near(player.position):
		if not stations.has(s):
			stations.append(s)
	_title.text = "Fabricação  (estações: %s)" % ", ".join(PackedStringArray(stations))

	for child in _list.get_children():
		_list.remove_child(child)
		child.queue_free()

	for r in CraftingManager.recipes_for(stations):
		var b := Button.new()
		var can := CraftingManager.missing_ingredients(r, player.inventory).is_empty()
		b.text = "%s x%d  (%s)" % [ItemDB.item_name(str(r["result"])), int(r["count"]),
			", ".join(PackedStringArray(CraftingManager.format_ingredients(r)))]
		b.disabled = not can
		b.pressed.connect(_on_craft.bind(r))
		_list.add_child(b)


func _on_craft(recipe: Dictionary) -> void:
	var err := CraftingManager.craft(recipe, player.inventory)
	if err != "":
		EventBus.notification.emit(err)
	else:
		EventBus.notification.emit("Fabricado: %s." % ItemDB.item_name(str(recipe["result"])))
	refresh()
