class_name DataLoader
extends RefCounted
## Leitura de arquivos JSON do projeto (pasta data/).


static func read_json(path: String) -> Variant:
	if not FileAccess.file_exists(path):
		push_error("Arquivo de dados não encontrado: %s" % path)
		return null
	var text := FileAccess.get_file_as_string(path)
	var parsed: Variant = JSON.parse_string(text)
	if parsed == null:
		push_error("JSON inválido: %s" % path)
	return parsed
