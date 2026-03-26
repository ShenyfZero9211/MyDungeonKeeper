extends Node3D

@onready var grid_map: GridMap = get_node("../NavigationRegion3D/GridMap")
@onready var camera: Camera3D = get_node("../Camera3D")

var tile_health = {} # (Vector3i) -> float
const MAX_HEALTH = 100.0

func _input(event):
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			_mark_tile_at_mouse()

func _mark_tile_at_mouse():
	var mouse_pos = get_viewport().get_mouse_position()
	var ray_origin = camera.project_ray_origin(mouse_pos)
	var ray_end = ray_origin + camera.project_ray_normal(mouse_pos) * 1000.0
	
	# Physics raycast to find the exact point of contact
	var space_state = get_world_3d().direct_space_state
	var query = PhysicsRayQueryParameters3D.create(ray_origin, ray_end)
	var result = space_state.intersect_ray(query)
	
	if result:
		var contact_point = result.position
		# Offset slightly inside the wall to get correct grid pos
		# If we hit a wall face, we want to know the wall's coordinate
		var normal = result.normal
		var map_pos = grid_map.local_to_map(grid_map.to_local(contact_point - normal * 0.1))
		_toggle_mark(map_pos)

func _toggle_mark(pos: Vector3i):
	var item = grid_map.get_cell_item(pos)
	if item == -1: return

	if not tile_health.has(pos):
		# Mark it
		if item == 1: # Earth
			grid_map.set_cell_item(pos, 3) # Marked Earth
		elif item == 2: # Gold
			grid_map.set_cell_item(pos, 4) # Marked Gold
		else:
			return # Not markable
			
		tile_health[pos] = MAX_HEALTH
		print("Marked tile at: ", pos)
		get_tree().call_group("imps", "search_for_task")
	else:
		# Unmark it
		if item == 3: # Marked Earth
			grid_map.set_cell_item(pos, 1) # Earth
		elif item == 4: # Marked Gold
			grid_map.set_cell_item(pos, 2) # Gold
			
		tile_health.erase(pos)
		print("Unmarked tile at: ", pos)

func dig_on_tile(pos: Vector3i, amount: float) -> bool:
	if tile_health.has(pos):
		tile_health[pos] -= amount
		if tile_health[pos] <= 0:
			grid_map.set_cell_item(pos, -1) # Remove wall (becomes floor)
			tile_health.erase(pos)
			_spawn_particles(pos)
			return true
	return false

func get_walkable_neighbor(pos: Vector3i) -> Vector3:
	var dirs = [Vector3i.FORWARD, Vector3i.BACK, Vector3i.LEFT, Vector3i.RIGHT]
	for d in dirs:
		var n_pos = pos + d
		if grid_map.get_cell_item(n_pos) == -1: # Empty/Floor in our GridMap logic
			return grid_map.map_to_local(n_pos)
	return grid_map.map_to_local(pos) # Fallback to center if no neighbor found

func _spawn_particles(pos: Vector3i):
	# Code to spawn GPUParticles3D at the tile position
	pass
