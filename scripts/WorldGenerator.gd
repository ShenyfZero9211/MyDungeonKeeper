@tool
extends Node3D

@onready var grid_map: GridMap = get_node("../NavigationRegion3D/GridMap")
@onready var nav_region: NavigationRegion3D = get_node("../NavigationRegion3D")
@onready var minions_node: Node3D = get_node("../Minions")

const IMP_SCENE = preload("res://scenes/Imp.tscn")

func _ready():
	# Procedurally generate our meshes if they don't exist
	_setup_mesh_library()
	_generate_random_dungeon()
	
	# Wait one frame for the GridMap to update its internal physics/meshes
	await get_tree().process_frame
	
	# Bake NavigationMesh so Imps can navigate the generated floor
	nav_region.bake_navigation_mesh()
	
	# Spawn Imps
	_spawn_imps(5)

func _setup_mesh_library():
	var mesh_lib = MeshLibrary.new()
	
	# ID 0: Floor
	var floor_mesh = BoxMesh.new()
	floor_mesh.size = Vector3(1, 0.1, 1)
	var floor_mat = StandardMaterial3D.new()
	floor_mat.albedo_color = Color.DARK_SLATE_BLUE
	floor_mesh.material = floor_mat
	mesh_lib.create_item(0)
	mesh_lib.set_item_mesh(0, floor_mesh)
	mesh_lib.set_item_name(0, "Floor")
	
	# ID 1: Earth Wall
	var wall_mesh = BoxMesh.new()
	wall_mesh.size = Vector3(1, 1, 1)
	var wall_mat = StandardMaterial3D.new()
	wall_mat.albedo_color = Color.SADDLE_BROWN
	wall_mesh.material = wall_mat
	mesh_lib.create_item(1)
	mesh_lib.set_item_mesh(1, wall_mesh)
	mesh_lib.set_item_name(1, "Earth")
	mesh_lib.set_item_shapes(1, [wall_mesh.create_convex_shape()]) # Add collision
	
	# ID 2: Gold Vein
	var gold_mesh = BoxMesh.new()
	gold_mesh.size = Vector3(1, 1, 1)
	var gold_mat = StandardMaterial3D.new()
	gold_mat.albedo_color = Color.GOLD
	gold_mesh.material = gold_mat
	mesh_lib.create_item(2)
	mesh_lib.set_item_mesh(2, gold_mesh)
	mesh_lib.set_item_name(2, "Gold")
	mesh_lib.set_item_shapes(2, [gold_mesh.create_convex_shape()]) # Add collision
	
	# ID 3: Marked Earth (Selection Visual)
	var marked_earth_mesh = BoxMesh.new()
	marked_earth_mesh.size = Vector3(1, 1, 1)
	var marked_earth_mat = StandardMaterial3D.new()
	marked_earth_mat.albedo_color = Color(1.0, 0.3, 0.3) # Reddish
	marked_earth_mat.emission_enabled = true
	marked_earth_mat.emission = Color(0.5, 0.1, 0.1)
	marked_earth_mesh.material = marked_earth_mat
	mesh_lib.create_item(3)
	mesh_lib.set_item_mesh(3, marked_earth_mesh)
	mesh_lib.set_item_name(3, "Marked Earth")
	mesh_lib.set_item_shapes(3, [marked_earth_mesh.create_convex_shape()])
	
	# ID 4: Marked Gold (Selection Visual)
	var marked_gold_mesh = BoxMesh.new()
	marked_gold_mesh.size = Vector3(1, 1, 1)
	var marked_gold_mat = StandardMaterial3D.new()
	marked_gold_mat.albedo_color = Color(1.0, 0.8, 0.3)
	marked_gold_mat.emission_enabled = true
	marked_gold_mat.emission = Color(0.5, 0.4, 0.1)
	marked_gold_mesh.material = marked_gold_mat
	mesh_lib.create_item(4)
	mesh_lib.set_item_mesh(4, marked_gold_mesh)
	mesh_lib.set_item_name(4, "Marked Gold")
	mesh_lib.set_item_shapes(4, [marked_gold_mesh.create_convex_shape()])
	
	grid_map.mesh_library = mesh_lib

func _generate_random_dungeon():
	# Fill a 20x20 area with earth, and a 6x6 floor area in center
	for x in range(-10, 10):
		for z in range(-10, 10):
			if abs(x) < 3 and abs(z) < 3:
				grid_map.set_cell_item(Vector3i(x, 0, z), 0)
			else:
				grid_map.set_cell_item(Vector3i(x, 0, z), 1)

func _spawn_imps(count: int):
	for i in range(count):
		var imp = IMP_SCENE.instantiate()
		minions_node.add_child(imp)
		# Random spawn position within floor area
		imp.global_position = Vector3(randf_range(-1, 1), 0.5, randf_range(-1, 1))
		print("Spawned Imp at: ", imp.global_position)
