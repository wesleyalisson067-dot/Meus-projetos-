class_name Inventory
extends RefCounted
## Inventário em slots com pilhas limitadas. Lógica pura, sem UI.
## Cada slot é null ou um Dictionary {"id": String, "count": int} (+ "dur" para ferramentas).

signal changed

var size: int = 20
var slots: Array = []


func _init(p_size: int = 20) -> void:
	size = p_size
	slots.resize(size)
	slots.fill(null)


func _new_stack(id: String, count: int) -> Dictionary:
	var st := {"id": id, "count": count}
	var tool: Variant = ItemDB.get_item(id).get("tool", null)
	if tool is Dictionary:
		st["dur"] = int(tool.get("durability", 10))
	return st


## Adiciona itens. Retorna a quantidade que NÃO coube.
func add(id: String, count: int = 1) -> int:
	var left: int = count
	var max_stack: int = ItemDB.stack_max(id)
	for i in size:
		if left <= 0:
			break
		var s: Variant = slots[i]
		if s != null and s["id"] == id and int(s["count"]) < max_stack:
			var moved: int = mini(left, max_stack - int(s["count"]))
			s["count"] = int(s["count"]) + moved
			left -= moved
	for i in size:
		if left <= 0:
			break
		if slots[i] == null:
			var moved_new: int = mini(left, max_stack)
			slots[i] = _new_stack(id, moved_new)
			left -= moved_new
	if left != count:
		changed.emit()
	return left


func can_fit(id: String, count: int = 1) -> bool:
	var max_stack: int = ItemDB.stack_max(id)
	var space := 0
	for s in slots:
		if s == null:
			space += max_stack
		elif s["id"] == id:
			space += max_stack - int(s["count"])
	return space >= count


func count_of(id: String) -> int:
	var total := 0
	for s in slots:
		if s != null and s["id"] == id:
			total += int(s["count"])
	return total


func has(id: String, count: int = 1) -> bool:
	return count_of(id) >= count


## Remove "count" itens do tipo id, de onde houver. Falha se não houver o suficiente.
func remove(id: String, count: int = 1) -> bool:
	if not has(id, count):
		return false
	var left: int = count
	for i in size:
		if left <= 0:
			break
		var s: Variant = slots[i]
		if s != null and s["id"] == id:
			var take: int = mini(left, int(s["count"]))
			s["count"] = int(s["count"]) - take
			left -= take
			if int(s["count"]) <= 0:
				slots[i] = null
	changed.emit()
	return true


## Remove até "count" itens de um slot específico. Retorna {"id", "count"} do que saiu.
func remove_at(index: int, count: int = 1) -> Dictionary:
	var s: Variant = slots[index]
	if s == null:
		return {}
	var take: int = mini(count, int(s["count"]))
	var removed := {"id": s["id"], "count": take}
	s["count"] = int(s["count"]) - take
	if int(s["count"]) <= 0:
		slots[index] = null
	changed.emit()
	return removed


## Gasta 1 de durabilidade da ferramenta do slot; quebra ao zerar.
func damage_tool(index: int) -> void:
	var s: Variant = slots[index]
	if s == null or not s.has("dur"):
		return
	s["dur"] = int(s["dur"]) - 1
	if int(s["dur"]) <= 0:
		slots[index] = null
	changed.emit()


func swap(a: int, b: int) -> void:
	var tmp: Variant = slots[a]
	slots[a] = slots[b]
	slots[b] = tmp
	changed.emit()


## Junta pilhas do mesmo item e compacta o inventário (ferramentas mantêm durabilidade).
func organize() -> void:
	var totals: Dictionary = {}
	var order: Array = []
	var tools: Array = []
	for s in slots:
		if s == null:
			continue
		if s.has("dur"):
			tools.append(s)
			continue
		var item_id: String = s["id"]
		if not totals.has(item_id):
			totals[item_id] = 0
			order.append(item_id)
		totals[item_id] = int(totals[item_id]) + int(s["count"])
	slots.fill(null)
	var idx := 0
	for item_id in order:
		var left: int = int(totals[item_id])
		var max_stack: int = ItemDB.stack_max(item_id)
		while left > 0 and idx < size:
			var take: int = mini(left, max_stack)
			slots[idx] = {"id": item_id, "count": take}
			idx += 1
			left -= take
	for t in tools:
		if idx < size:
			slots[idx] = t
			idx += 1
	changed.emit()


func to_array() -> Array:
	return slots.duplicate(true)


func from_array(data: Array) -> void:
	slots.fill(null)
	for i in mini(data.size(), size):
		var raw: Variant = data[i]
		if raw is Dictionary and ItemDB.has_item(str(raw.get("id", ""))):
			var st := {"id": str(raw["id"]), "count": int(raw.get("count", 1))}
			if raw.has("dur"):
				st["dur"] = int(raw["dur"])
			slots[i] = st
	changed.emit()
