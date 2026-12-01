class_name Hud
extends CanvasLayer
## HUD em jogo: barras de status (canto superior esquerdo), horário/clima/bioma (superior direito),
## atalhos (inferior) e notificações. Tela de morte.

var world: GameWorld = null
var player: Player = null

var _bars: Dictionary = {}
var _level_label: Label
var _time_label: Label
var _hotbar: Array = []
var _notice: Label
var _notice_time: float = 0.0
var _death: ColorRect


func setup(p_world: GameWorld, p_player: Player) -> void:
	world = p_world
	player = p_player
	layer = 5

	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	var left := VBoxContainer.new()
	left.position = Vector2(6, 6)
	left.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(left)
	for key in ["vida", "fome", "sede", "energia"]:
		var row := HBoxContainer.new()
		var lbl := Label.new()
		lbl.text = key.capitalize()
		lbl.custom_minimum_size = Vector2(44, 0)
		var bar := ProgressBar.new()
		bar.custom_minimum_size = Vector2(90, 8)
		bar.show_percentage = false
		bar.max_value = 100.0
		row.add_child(lbl)
		row.add_child(bar)
		left.add_child(row)
		_bars[key] = bar
	_level_label = Label.new()
	left.add_child(_level_label)

	_time_label = Label.new()
	_time_label.anchor_left = 1.0
	_time_label.anchor_right = 1.0
	_time_label.offset_left = -220.0
	_time_label.offset_right = -6.0
	_time_label.offset_top = 6.0
	_time_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	root.add_child(_time_label)

	var hotbar_box := HBoxContainer.new()
	hotbar_box.anchor_left = 0.5
	hotbar_box.anchor_right = 0.5
	hotbar_box.anchor_top = 1.0
	hotbar_box.anchor_bottom = 1.0
	hotbar_box.offset_left = -120.0
	hotbar_box.offset_right = 120.0
	hotbar_box.offset_top = -36.0
	hotbar_box.offset_bottom = -6.0
	hotbar_box.alignment = BoxContainer.ALIGNMENT_CENTER
	hotbar_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hotbar_box)
	for i in 5:
		var panel := PanelContainer.new()
		panel.custom_minimum_size = Vector2(44, 30)
		var l := Label.new()
		l.text = str(i + 1)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		panel.add_child(l)
		hotbar_box.add_child(panel)
		_hotbar.append({"panel": panel, "label": l})

	_notice = Label.new()
	_notice.anchor_left = 0.5
	_notice.anchor_right = 0.5
	_notice.offset_left = -200.0
	_notice.offset_right = 200.0
	_notice.offset_top = 40.0
	_notice.offset_bottom = 60.0
	_notice.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(_notice)
	EventBus.notification.connect(_on_notice)

	_death = ColorRect.new()
	_death.color = Color(0.45, 0.0, 0.0, 0.6)
	_death.set_anchors_preset(Control.PRESET_FULL_RECT)
	_death.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_death.visible = false
	root.add_child(_death)
	var death_label := Label.new()
	death_label.text = "VOCÊ MORREU"
	death_label.set_anchors_preset(Control.PRESET_FULL_RECT)
	death_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	death_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_death.add_child(death_label)
	EventBus.player_died.connect(func() -> void: _death.visible = true)
	EventBus.player_respawned.connect(func() -> void: _death.visible = false)


func _on_notice(text: String) -> void:
	_notice.text = text
	_notice_time = 2.5


func _set_bar(key: String, ratio: float) -> void:
	var bar: ProgressBar = _bars[key]
	bar.value = clampf(ratio, 0.0, 1.0) * 100.0


func _process(delta: float) -> void:
	if player == null or world == null or player.stats == null:
		return
	var s := player.stats
	_set_bar("vida", s.health / s.max_health)
	_set_bar("fome", s.hunger / s.max_hunger)
	_set_bar("sede", s.thirst / s.max_hunger)
	_set_bar("energia", s.energy / s.max_energy)
	_level_label.text = "Nível %d  XP %d/%d" % [s.level, s.xp, s.xp_to_next()]

	var hour := TimeManager.get_hour()
	var hh := int(hour)
	var mm := int((hour - hh) * 60.0)
	var period := "Noite" if TimeManager.is_night() else "Dia"
	_time_label.text = "Dia %d  %02d:%02d  %s\n%s" % [
		TimeManager.day_count, hh, mm, period, world.biome_name_at(player.position)]

	for i in 5:
		var st: Variant = player.inventory.slots[i]
		var lbl: Label = _hotbar[i]["label"]
		var panel: PanelContainer = _hotbar[i]["panel"]
		if st == null:
			lbl.text = str(i + 1)
		else:
			lbl.text = "%s\n%d" % [ItemDB.item_name(str(st["id"])).left(6), int(st["count"])]
		panel.modulate = Color(1.0, 0.95, 0.4) if i == player.selected_slot else Color.WHITE

	if _notice_time > 0.0:
		_notice_time -= delta
		if _notice_time <= 0.0:
			_notice.text = ""
