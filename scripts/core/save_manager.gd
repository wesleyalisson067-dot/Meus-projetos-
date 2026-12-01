extends Node
## Salvamento seguro (autoload SaveManager).
## Grava primeiro num arquivo temporário e só depois troca o arquivo final,
## para que uma queda no meio da gravação não corrompa o save anterior.

const SAVE_PATH := "user://ashen_wild_save.json"
const TMP_PATH := "user://ashen_wild_save.tmp"


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func save_game(data: Dictionary) -> bool:
	var file := FileAccess.open(TMP_PATH, FileAccess.WRITE)
	if file == null:
		push_error("Falha ao abrir arquivo temporário de save (erro %d)." % FileAccess.get_open_error())
		return false
	file.store_string(JSON.stringify(data, "\t"))
	file.close()

	var err := DirAccess.rename_absolute(TMP_PATH, SAVE_PATH)
	if err != OK:
		# Alguns sistemas não sobrescrevem com rename: remove o antigo e tenta de novo.
		if FileAccess.file_exists(SAVE_PATH):
			DirAccess.remove_absolute(SAVE_PATH)
		err = DirAccess.rename_absolute(TMP_PATH, SAVE_PATH)
	if err != OK:
		push_error("Falha ao finalizar o save (erro %d)." % err)
		return false
	EventBus.game_saved.emit()
	return true


func load_game() -> Dictionary:
	if not has_save():
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if parsed is Dictionary and int(parsed.get("version", 0)) == GameManager.SAVE_VERSION:
		return parsed
	push_error("Save inválido ou de versão incompatível.")
	return {}
