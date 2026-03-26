extends CharacterBody3D

@onready var navigation_agent: NavigationAgent3D = $NavigationAgent3D
@onready var model: MeshInstance3D = $Model

var speed = 3.0
var base_speed = 3.0
var slap_boost = 1.0
var slap_timer = 0.0

var current_task_pos: Vector3i = Vector3i.ZERO
var is_digging = false

var states = ["IDLE", "MOVE", "WORK", "SLAPPED"]
var current_state = "IDLE"

func _ready():
	add_to_group("imps")
	navigation_agent.path_desired_distance = 0.5
	navigation_agent.target_desired_distance = 1.0

func slap():
	slap_boost = 3.0
	slap_timer = 5.0
	current_state = "SLAPPED"
	# Visual flash (red)
	var material = model.get_active_material(0)
	if material is StandardMaterial3D:
		material.albedo_color = Color.RED
	
	# Small knockback
	velocity = global_transform.basis.z * -5.0

func _physics_process(delta):
	# Update slap timer
	if slap_timer > 0:
		slap_timer -= delta
		if slap_timer <= 0:
			slap_boost = 1.0
			var material = model.get_active_material(0)
			if material is StandardMaterial3D:
				material.albedo_color = Color.BLUE
	
	match current_state:
		"IDLE":
			search_for_task()
		"MOVE":
			move_to_target(delta)
		"WORK":
			do_work(delta)

func search_for_task():
	# Request task from DungeonManager
	var manager = get_node("../../DungeonManager")
	var tasks = manager.tile_health.keys()
	if tasks.size() > 0:
		# Pick nearest task
		current_task_pos = tasks[randi() % tasks.size()]
		# Target a walkable neighbor, not the wall center
		navigation_agent.target_position = manager.get_walkable_neighbor(current_task_pos)
		current_state = "MOVE"

func move_to_target(_delta):
	if navigation_agent.is_navigation_finished():
		current_state = "WORK"
		return

	var next_path_pos = navigation_agent.get_next_path_position()
	var new_velocity = (next_path_pos - global_position).normalized() * speed * slap_boost
	velocity = new_velocity
	move_and_slide()

func do_work(delta):
	var manager = get_node("../../DungeonManager")
	var completed = manager.dig_on_tile(current_task_pos, 20.0 * delta * slap_boost)
	
	if completed:
		current_state = "IDLE"
	elif not manager.tile_health.has(current_task_pos):
		current_state = "IDLE"
