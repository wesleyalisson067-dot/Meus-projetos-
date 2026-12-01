extends Node
## Orquestrador: menu principal, criação do mundo/HUD/painéis, pausa, autosave e troca de telas.

const AUTOSAVE_SECONDS := 180.0

var world: GameWorld = null
var player: Player = null

var _ui: CanvasLayer
var _menu: MainMenu
var _pause: PauseMenu
var _hud: Hud = null
var _inventory: InventoryPanel = null
var _crafting: CraftingPanel = null
var _chest: ChestPanel = null
var _modal: Control = null
var _autosave: Timer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

	_ui = CanvasLayer.new()
	_ui.layer = 10
	_ui.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(_ui)

	_menu = MainMenu.new()
	_ui.add_child(_menu)
	_menu.new_game_requested.connect(_on_new_game)
	_menu.continue_requested.connect(_on_continue)
	_menu.quit_requested.connect(func() -> void: get_tree().quit())
	_menu.refresh(SaveManager.has_save())

	_pause = PauseMenu.new()
	_ui.add_child(_pause)
	_pause.resume_requested.connect(_close_modal)
	_pause.inventory_requested.connect(_open_inventory)
	_pause.save_requested.connect(_save_game)
	_pause.menu_requested.connect(_return_to_menu)

	EventBus.night_started.connect(func(_d: int) -> void: _save_game())
	EventBus.chest_requested.connect(_open_chest)
	EventBus.station_requested.connect(_open_crafting)

	_autosave = Timer.new()
	_autosave.wait_time = AUTOSAVE_SECONDS
	_autosave.timeout.connect(_save_game)
	add_child(_autosave)


# --- Menu principal --------------------------------------------------------------

func _on_new_game(seed_value: int) -> void:
	TimeManager.reset()
	_start(seed_value, {})


func _on_continue() -> void:
	var data := SaveManager.load_game()
	if data.is_empty():
		_menu.refresh(false)
		return
	_start(int(data.get("seed", 0)), data)


func _start(seed_value: int, save: Dictionary) -> void:
	_clear_game()
	if save.has("time"):
		TimeManager.from_dict(save["time"])
	GameManager.world_seed = seed_value
	GameManager.is_playing = true

	world = GameWorld.new()
	add_child(world)
	world.start(seed_value, save)
	player = world.player

	_hud = Hud.new()
	add_child(_hud)
	_hud.setup(world, player)

	_inventory = InventoryPanel.new()
	_ui.add_child(_inventory)
	_inventory.setup(player)
	_inventory.close_requested.connect(_close_modal)
	_inventory.craft_requested.connect(func() -> void: _open_crafting("hand"))
	_inventory.hide()

	_crafting = CraftingPanel.new()
	_ui.add_child(_crafting)
	_crafting.setup(player, world)
	_crafting.close_requested.connect(_close_modal)
	_crafting.hide()

	_chest = ChestPanel.new()
	_ui.add_child(_chest)
	_chest.setup(player)
	_chest.close_requested.connect(_close_modal)
	_chest.hide()

	_menu.hide()
	_close_modal()
	_autosave.start()


func _clear_game() -> void:
	for n in [_hud, _inventory, _crafting, _chest, world]:
		if n != null and is_instance_valid(n):
			n.queue_free()
	_hud = null
	_inventory = null
	_crafting = null
	_chest = null
	world = null
	player = null
	_modal = null
	get_tree().paused = false


# --- Painéis modais -------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if world == null:
		return
	if event.is_action_pressed("pause"):
		if _modal != null:
			_close_modal()
		else:
			_show_modal(_pause)
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("inventory"):
		if _modal == _inventory:
			_close_modal()
		else:
			_open_inventory()
		get_viewport().set_input_as_handled()


func _show_modal(p: Control) -> void:
	if _modal != null and _modal != p:
		_modal.hide()
	_modal = p
	p.show()
	get_tree().paused = true


func _close_modal() -> void:
	if _modal != null:
		_modal.hide()
	_modal = null
	get_tree().paused = false


func _open_inventory() -> void:
	if _inventory == null:
		return
	_inventory.refresh()
	_show_modal(_inventory)


func _open_crafting(station: String) -> void:
	if _crafting == null:
		return
	_crafting.open(station)
	_show_modal(_crafting)


func _open_chest(node: Node) -> void:
	if _chest == null:
		return
	_chest.open(node)
	_show_modal(_chest)


# --- Salvamento -----------------------------------------------------------------

func _save_game() -> void:
	if world == null:
		return
	if SaveManager.save_game(world.build_save()):
		EventBus.notification.emit("Jogo salvo.")
	else:
		EventBus.notification.emit("Falha ao salvar.")


func _return_to_menu() -> void:
	_save_game()
	_autosave.stop()
	GameManager.is_playing = false
	_clear_game()
	_menu.refresh(SaveManager.has_save())
	_menu.show()
