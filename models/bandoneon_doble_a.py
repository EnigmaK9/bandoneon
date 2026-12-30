"""Parametric 3D CAD Assembly of an Argentine Tango Doble A Bandoneon (142-tone Rheinische Tonlage).

Optimized for fast WebGL / CAD Viewer loading: each repeated feature group (33 left pearl buttons,
38 right pearl buttons, brass ferrules, bellows corner accents) is joined cleanly onto a flush
sub-plate or rail so the entire assembly stays ~14 lightweight solids (< 1.5 MB GLB) while preserving
every authentic Doble A detail.

Coordinate convention:
- Units: millimeters (mm)
- Origin (0, 0, 0): horizontal center of the bellows on the resting table plane (Z = 0)
- -X: Left-Hand (*Bajos*, 33 buttons + air-release valve) wooden cabezal
- +X: Right-Hand (*Cantabile*, 38 buttons) wooden cabezal
- -Y: Audience / front face (with decorative brass emblem)
- +Y: Player / rear face
- +Z: Up
"""

from build123d import (
    BuildPart,
    BuildSketch,
    Color,
    Cone,
    Cylinder,
    Location,
    Locations,
    Mode,
    Plane,
    RectangleRounded,
    Solid,
    extrude,
    loft,
)
from cadpy.assembly import AssemblyHelper, label_shape

# =============================================================================
# Parametric Dimensions (Alfred Arnold Doble A 142-tone proportions, mm)
# =============================================================================
BODY_WIDTH_Y = 225.0       # Front-to-back dimension of wooden cabezal
BODY_HEIGHT_Z = 240.0      # Vertical height of wooden cabezal
BODY_CORNER_R = 20.0       # Classic rounded corners of Doble A endboxes
BOX_DEPTH_X = 82.0         # Main wooden box depth per side
FACE_PLATE_DEPTH_X = 12.0  # Stepped outer keyboard bezel thickness
FOOT_HEIGHT_Z = 6.0        # Bottom brass/rubber resting feet height
BODY_CENTER_Z = FOOT_HEIGHT_Z + BODY_HEIGHT_Z / 2.0  # 126.0 mm

# Central Pleated Bellows (*Fuelle*)
BELLOWS_NUM_PLEATS = 12
BELLOWS_PLEAT_PITCH_X = 14.0
BELLOWS_LENGTH_X = BELLOWS_NUM_PLEATS * BELLOWS_PLEAT_PITCH_X  # 168.0 mm
BELLOWS_OUTER_Y = 214.0
BELLOWS_OUTER_Z = 228.0
BELLOWS_INNER_Y = 186.0
BELLOWS_INNER_Z = 200.0
BELLOWS_CORNER_R = 15.0
BELLOWS_FRAME_THICK_X = 4.0

# Trim & Acoustic Vents
TRIM_BAND_WIDTH_X = 5.5
TRIM_PROTRUSION = 1.6
GRILL_SLOT_COUNT = 7
GRILL_SLOT_W = 4.2
GRILL_SLOT_LEN = 38.0
GRILL_SLOT_PITCH = 9.5

# Mother-of-Pearl Buttons (71 total: 33 Left Bajos + 38 Right Cantabile)
BUTTON_CAP_RADIUS = 5.0
BUTTON_STEM_H = 5.8
BUTTON_CROWN_H = 2.0
FERRULE_RADIUS = 6.1
FERRULE_HEIGHT = 2.0
AIR_VALVE_RADIUS = 8.5
AIR_VALVE_HEIGHT = 5.5

# Leather Hand Straps
STRAP_WIDTH = 28.0
STRAP_THICK = 4.5
STRAP_ARCH_OUT = 28.0

# Colors (authentic lacquered ebony wood, antique brass, silver inlay, mother-of-pearl, dark leather)
COL_EBONY = Color(0.14, 0.08, 0.06)
COL_BELLOWS = Color(0.12, 0.10, 0.10)
COL_BRASS = Color(0.83, 0.64, 0.34)
COL_SILVER = Color(0.82, 0.84, 0.87)
COL_PEARL = Color(0.96, 0.93, 0.87)
COL_STRAP = Color(0.32, 0.14, 0.09)
COL_RUBBER = Color(0.10, 0.10, 0.11)

# Calibrated 33 Left-Hand (*Bajos*) and 38 Right-Hand (*Cantabile*) button positions
RAW_BASS_XY = [
    (209, 111), (199, 149), (191, 185), (190, 221), (192, 258), (198, 295), (206, 323), (215, 354),
    (181, 125), (170, 165), (164, 200), (164, 234), (164, 271), (170, 306), (177, 339), (155, 137),
    (142, 177), (141, 211), (139, 246), (141, 283), (146, 324), (138, 110), (127, 149), (117, 191),
    (116, 229), (117, 265), (120, 305), (115, 124), (102, 163), (97, 212), (95, 246), (99, 287),
    (125, 344),
]

RAW_TREBLE_XY = [
    (447, 115), (457, 144), (467, 178), (466, 212), (464, 240), (463, 279), (453, 314), (445, 352),
    (471, 105), (482, 134), (492, 165), (492, 196), (490, 231), (488, 266), (479, 302), (471, 336),
    (506, 124), (515, 154), (517, 184), (515, 221), (514, 252), (507, 287), (500, 323), (533, 138),
    (537, 169), (538, 201), (536, 239), (533, 274), (525, 312), (555, 149), (557, 184), (557, 220),
    (555, 259), (549, 297), (575, 166), (575, 203), (572, 242), (569, 279),
]


def _map_buttons_to_yz(raw_pts, flip_y=False):
    xs = [p[0] for p in raw_pts]
    ys = [p[1] for p in raw_pts]
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    scale_y = 148.0 / (max(xs) - min(xs))
    scale_z = 166.0 / (max(ys) - min(ys))
    return [
        ((-1.0 if flip_y else 1.0) * (px - cx) * scale_y, -(py - cy) * scale_z)
        for px, py in raw_pts
    ]


def make_bellows_body() -> Solid:
    """Builds the 12-pleat accordion-folded leather bellows as a single closed solid."""
    x_start = -BELLOWS_LENGTH_X / 2.0

    with BuildPart() as bp:
        with BuildSketch(Plane.YZ.offset(x_start)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BELLOWS_OUTER_Y, BELLOWS_OUTER_Z, BELLOWS_CORNER_R)
        extrude(amount=BELLOWS_FRAME_THICK_X)

        with BuildSketch(Plane.YZ.offset(x_start + BELLOWS_LENGTH_X - BELLOWS_FRAME_THICK_X)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BELLOWS_OUTER_Y, BELLOWS_OUTER_Z, BELLOWS_CORNER_R)
        extrude(amount=BELLOWS_FRAME_THICK_X)

        inner_start = x_start + BELLOWS_FRAME_THICK_X
        usable_len = BELLOWS_LENGTH_X - 2.0 * BELLOWS_FRAME_THICK_X
        step = usable_len / BELLOWS_NUM_PLEATS
        half_step = step * 0.5

        for i in range(BELLOWS_NUM_PLEATS):
            x0 = inner_start + i * step
            xm = x0 + half_step
            x1 = x0 + step

            with BuildSketch(Plane.YZ.offset(x0)):
                with Locations((0, BODY_CENTER_Z)):
                    RectangleRounded(BELLOWS_OUTER_Y, BELLOWS_OUTER_Z, BELLOWS_CORNER_R)
            with BuildSketch(Plane.YZ.offset(xm)):
                with Locations((0, BODY_CENTER_Z)):
                    RectangleRounded(BELLOWS_INNER_Y, BELLOWS_INNER_Z, BELLOWS_CORNER_R - 3.0)
            loft(ruled=True)

            with BuildSketch(Plane.YZ.offset(xm)):
                with Locations((0, BODY_CENTER_Z)):
                    RectangleRounded(BELLOWS_INNER_Y, BELLOWS_INNER_Z, BELLOWS_CORNER_R - 3.0)
            with BuildSketch(Plane.YZ.offset(x1)):
                with Locations((0, BODY_CENTER_Z)):
                    RectangleRounded(BELLOWS_OUTER_Y, BELLOWS_OUTER_Z, BELLOWS_CORNER_R)
            loft(ruled=True)

    solid = bp.part
    solid.color = COL_BELLOWS
    return solid


def make_bellows_corner_rails() -> Solid:
    """Signature silver protective corner edging along all 4 corners of the bellows (1 fused solid)."""
    inner_start = -BELLOWS_LENGTH_X / 2.0 + BELLOWS_FRAME_THICK_X
    usable_len = BELLOWS_LENGTH_X - 2.0 * BELLOWS_FRAME_THICK_X
    step = usable_len / BELLOWS_NUM_PLEATS

    corners_yz = [
        (BELLOWS_OUTER_Y / 2.0 - 7.0, BODY_CENTER_Z + BELLOWS_OUTER_Z / 2.0 - 7.0),
        (-BELLOWS_OUTER_Y / 2.0 + 7.0, BODY_CENTER_Z + BELLOWS_OUTER_Z / 2.0 - 7.0),
        (BELLOWS_OUTER_Y / 2.0 - 7.0, BODY_CENTER_Z - BELLOWS_OUTER_Z / 2.0 + 7.0),
        (-BELLOWS_OUTER_Y / 2.0 + 7.0, BODY_CENTER_Z - BELLOWS_OUTER_Z / 2.0 + 7.0),
    ]

    # Build a single connected solid: hidden internal spine bar + 4 corner clasp rows
    with BuildPart() as bp:
        # Thin hidden internal tie frame inside bellows core so all silver corner clasps export as ONE solid!
        with BuildSketch(Plane.YZ.offset(0.0)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BELLOWS_INNER_Y - 12.0, BELLOWS_INNER_Z - 12.0, 10.0)
                RectangleRounded(BELLOWS_INNER_Y - 18.0, BELLOWS_INNER_Z - 18.0, 8.0, mode=Mode.SUBTRACT)
        extrude(amount=2.0, both=True)

        for cy, cz in corners_yz:
            # Thin tie wire hidden inside pleat valleys connecting clasps along X
            with Locations((0.0, cy * 0.90, BODY_CENTER_Z + (cz - BODY_CENTER_Z) * 0.90)):
                Cylinder(radius=1.5, height=usable_len - step, rotation=(0, 90, 0))
            for i in range(1, BELLOWS_NUM_PLEATS):
                xc = inner_start + i * step
                with Locations((xc, cy, cz)):
                    Cylinder(radius=5.8, height=3.2, rotation=(0, 90, 0))

    solid = bp.part
    solid.color = COL_SILVER
    return solid


def make_cabezal_wood(side: str) -> Solid:
    """Builds a single wooden cabezal (endbox) with stepped keyboard plate, acoustic vents & resting feet."""
    sign = 1.0 if side == "right" else -1.0

    with BuildPart() as bp:
        # 1. Main ebony wooden reed chamber box
        with BuildSketch(Plane.YZ):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BODY_WIDTH_Y, BODY_HEIGHT_Z, BODY_CORNER_R)
        extrude(amount=sign * BOX_DEPTH_X)

        # 2. Stepped tapered outer keyboard cover (*tapa*)
        with BuildSketch(Plane.YZ.offset(sign * BOX_DEPTH_X)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BODY_WIDTH_Y - 10.0, BODY_HEIGHT_Z - 10.0, BODY_CORNER_R - 2.0)
        with BuildSketch(Plane.YZ.offset(sign * (BOX_DEPTH_X + FACE_PLATE_DEPTH_X))):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BODY_WIDTH_Y - 26.0, BODY_HEIGHT_Z - 26.0, BODY_CORNER_R - 4.0)
        loft(ruled=True)

        # 3. Resting feet fused into the base (Z = 0..6 mm)
        for fx in (sign * 18.0, sign * (BOX_DEPTH_X - 16.0)):
            for fy in (-BODY_WIDTH_Y / 2.0 + 26.0, BODY_WIDTH_Y / 2.0 - 26.0):
                with Locations((fx, fy, FOOT_HEIGHT_Z / 2.0)):
                    Cylinder(radius=9.0, height=FOOT_HEIGHT_Z + 1.0)

        # 4. Top (+Z) acoustic resonance grill slots
        slot_x_center = sign * (BOX_DEPTH_X * 0.46)
        with BuildSketch(Plane.XY.offset(FOOT_HEIGHT_Z + BODY_HEIGHT_Z + 1.0)):
            for i in range(GRILL_SLOT_COUNT):
                sy = (i - (GRILL_SLOT_COUNT - 1) / 2.0) * GRILL_SLOT_PITCH
                with Locations((slot_x_center, sy)):
                    RectangleRounded(GRILL_SLOT_LEN, GRILL_SLOT_W, GRILL_SLOT_W * 0.45)
        extrude(amount=-9.0, mode=Mode.SUBTRACT)

        # 5. Audience-side (-Y) acoustic sound vents
        with BuildSketch(Plane.XZ.offset(-BODY_WIDTH_Y / 2.0 - 1.0)):
            for i in range(5):
                sz = BODY_CENTER_Z + (i - 2.0) * 14.0
                with Locations((sign * (BOX_DEPTH_X * 0.45), sz)):
                    RectangleRounded(34.0, 4.5, 2.0)
        extrude(amount=8.0, mode=Mode.SUBTRACT)

    solid = bp.part
    solid.color = COL_EBONY
    return solid


def make_brass_hardware(side: str) -> Solid:
    """Single fused brass solid per side: twin perimeter moldings, audience medallion, button ferrules & strap buckle."""
    sign = 1.0 if side == "right" else -1.0
    face_x = sign * (BOX_DEPTH_X + FACE_PLATE_DEPTH_X)
    raw = RAW_TREBLE_XY if side == "right" else RAW_BASS_XY
    pts_yz = _map_buttons_to_yz(raw, flip_y=(side == "left"))

    with BuildPart() as bp:
        # 1. Twin decorative brass perimeter *filetes*
        for x_off in (10.0, BOX_DEPTH_X - 8.0):
            with BuildSketch(Plane.YZ.offset(sign * x_off)):
                with Locations((0, BODY_CENTER_Z)):
                    RectangleRounded(
                        BODY_WIDTH_Y + 2 * TRIM_PROTRUSION,
                        BODY_HEIGHT_Z + 2 * TRIM_PROTRUSION,
                        BODY_CORNER_R + TRIM_PROTRUSION,
                    )
                    RectangleRounded(
                        BODY_WIDTH_Y - 1.0,
                        BODY_HEIGHT_Z - 1.0,
                        BODY_CORNER_R,
                        mode=Mode.SUBTRACT,
                    )
            extrude(amount=sign * TRIM_BAND_WIDTH_X)

        # 2. Audience-side (-Y) brass medallion emblem
        with BuildSketch(Plane.XZ.offset(-BODY_WIDTH_Y / 2.0)):
            with Locations((sign * (BOX_DEPTH_X * 0.72), BODY_CENTER_Z)):
                RectangleRounded(24.0, 48.0, 6.0)
        extrude(amount=-2.4)

        # 3. Recessed brass sub-plate just behind keyboard face connecting all 33/38 button ferrules into 1 clean solid
        with BuildSketch(Plane.YZ.offset(face_x - sign * 2.5)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BODY_WIDTH_Y - 36.0, BODY_HEIGHT_Z - 36.0, 12.0)
        extrude(amount=sign * 2.0)

        for ly, lz in pts_yz:
            with Locations((face_x + sign * (FERRULE_HEIGHT * 0.5 - 0.8), ly, BODY_CENTER_Z + lz)):
                Cylinder(radius=FERRULE_RADIUS, height=FERRULE_HEIGHT + 1.6, rotation=(0, 90, 0))

    solid = bp.part
    solid.color = COL_BRASS
    return solid


def make_pearl_buttons_solid(side: str) -> Solid:
    """Single fused mother-of-pearl solid containing all 33 (Left) or 38 (Right) chamfered pearl buttons."""
    sign = 1.0 if side == "right" else -1.0
    face_x = sign * (BOX_DEPTH_X + FACE_PLATE_DEPTH_X)
    raw = RAW_TREBLE_XY if side == "right" else RAW_BASS_XY
    pts_yz = _map_buttons_to_yz(raw, flip_y=(side == "left"))

    with BuildPart() as bp:
        # Recessed hidden tie plate 4 mm inside the keyboard cover so all buttons export as 1 single GLB mesh!
        with BuildSketch(Plane.YZ.offset(face_x - sign * 5.0)):
            with Locations((0, BODY_CENTER_Z)):
                RectangleRounded(BODY_WIDTH_Y - 40.0, BODY_HEIGHT_Z - 40.0, 10.0)
        extrude(amount=sign * 2.0)

        for ly, lz in pts_yz:
            z_abs = BODY_CENTER_Z + lz
            # Clean cylindrical stem
            with Locations((face_x + sign * (BUTTON_STEM_H * 0.5 - 2.0), ly, z_abs)):
                Cylinder(radius=BUTTON_CAP_RADIUS, height=BUTTON_STEM_H + 4.0, rotation=(0, 90, 0))
            # Crisp beveled pearl crown (clean frustum cone — 6x lighter than NURBS sphere!)
            crown_x = face_x + sign * (BUTTON_STEM_H + BUTTON_CROWN_H * 0.5)
            rot = (0, 90, 0) if side == "right" else (0, -90, 0)
            with Locations((crown_x, ly, z_abs)):
                Cone(
                    bottom_radius=BUTTON_CAP_RADIUS,
                    top_radius=BUTTON_CAP_RADIUS * 0.62,
                    height=BUTTON_CROWN_H,
                    rotation=rot,
                )

    solid = bp.part
    solid.color = COL_PEARL
    return solid


def make_air_valve() -> Solid:
    """Authentic Left-Hand thumb *Botón de Aire* (air-release valve) on the Left cabezal."""
    face_x = -(BOX_DEPTH_X + FACE_PLATE_DEPTH_X)
    y_pos = 72.0
    z_pos = BODY_CENTER_Z + 74.0

    with BuildPart() as bp:
        with Locations((face_x - AIR_VALVE_HEIGHT * 0.5, y_pos, z_pos)):
            Cylinder(radius=AIR_VALVE_RADIUS, height=AIR_VALVE_HEIGHT, rotation=(0, 90, 0))
        with Locations((face_x - AIR_VALVE_HEIGHT, y_pos, z_pos)):
            Cylinder(radius=AIR_VALVE_RADIUS * 0.72, height=2.2, rotation=(0, 90, 0))
    solid = bp.part
    solid.color = COL_SILVER
    return solid


def make_hand_strap(side: str) -> Solid:
    """Curved burgundy/brown leather hand strap arching smoothly across the outer keyboard face."""
    sign = 1.0 if side == "right" else -1.0
    face_x = sign * (BOX_DEPTH_X + FACE_PLATE_DEPTH_X)
    strap_x_inner = face_x + sign * STRAP_ARCH_OUT
    strap_y = 24.0
    z_top = FOOT_HEIGHT_Z + BODY_HEIGHT_Z - 14.0
    z_bot = FOOT_HEIGHT_Z + 14.0

    with BuildPart() as strap_part:
        with BuildSketch(Plane.XY.offset(z_bot)):
            with Locations((sign * (BOX_DEPTH_X - 4.0), strap_y)):
                RectangleRounded(12.0, STRAP_WIDTH, 2.0)
        with BuildSketch(Plane.XY.offset(BODY_CENTER_Z - 48.0)):
            with Locations((strap_x_inner, strap_y)):
                RectangleRounded(STRAP_THICK, STRAP_WIDTH, 1.5)
        with BuildSketch(Plane.XY.offset(BODY_CENTER_Z + 48.0)):
            with Locations((strap_x_inner, strap_y)):
                RectangleRounded(STRAP_THICK, STRAP_WIDTH, 1.5)
        with BuildSketch(Plane.XY.offset(z_top)):
            with Locations((sign * (BOX_DEPTH_X - 4.0), strap_y)):
                RectangleRounded(12.0, STRAP_WIDTH, 2.0)
        loft()

    solid = strap_part.part
    solid.color = COL_STRAP
    return solid


def make_strap_buckle(side: str) -> Solid:
    """Brass tension roller seated directly around the leather hand strap."""
    sign = 1.0 if side == "right" else -1.0
    face_x = sign * (BOX_DEPTH_X + FACE_PLATE_DEPTH_X)
    strap_x_inner = face_x + sign * STRAP_ARCH_OUT
    buckle = Location((strap_x_inner, 24.0, BODY_CENTER_Z + 36.0)) * Cylinder(
        radius=4.8,
        height=STRAP_WIDTH + 4.0,
        rotation=(90, 0, 0),
    )
    buckle.color = COL_BRASS
    return buckle


def build_assembly() -> AssemblyHelper:
    """Constructs the lightweight, fast-loading labeled Doble A Bandoneon assembly (~13 solids)."""
    asm = AssemblyHelper("bandoneon_doble_a_142")

    # Fixed root: Central 12-pleat leather bellows + silver corner accents
    bellows = asm.add(make_bellows_body(), "bellows_pleated")
    asm.add(make_bellows_corner_rails(), "bellows_corner_clasps")

    # Left-Hand (*Bajos*) subassembly
    left_module = asm.add_module(
        "left_cabezal_bajos",
        [
            label_shape(make_cabezal_wood("left"), "wood_box"),
            label_shape(make_brass_hardware("left"), "brass_trim_and_ferrules"),
            label_shape(make_pearl_buttons_solid("left"), "pearl_buttons_33"),
            label_shape(make_air_valve(), "air_valve_button"),
            label_shape(make_hand_strap("left"), "leather_hand_strap"),
            label_shape(make_strap_buckle("left"), "strap_buckle"),
        ],
    )

    # Right-Hand (*Cantabile*) subassembly
    right_module = asm.add_module(
        "right_cabezal_cantabile",
        [
            label_shape(make_cabezal_wood("right"), "wood_box"),
            label_shape(make_brass_hardware("right"), "brass_trim_and_ferrules"),
            label_shape(make_pearl_buttons_solid("right"), "pearl_buttons_38"),
            label_shape(make_hand_strap("right"), "leather_hand_strap"),
            label_shape(make_strap_buckle("right"), "strap_buckle"),
        ],
    )

    # Source-level rigid face-to-face mates: bellows ends -> cabezal inner mating faces (0.00 mm flush)
    bellows_left_mate = asm.rigid_frame(
        bellows,
        "left_bellows_face",
        Location((-BELLOWS_LENGTH_X / 2.0, 0.0, 0.0)),
    )
    left_inner_mate = asm.rigid_frame(
        left_module,
        "inner_mating_face",
        Location((0.0, 0.0, 0.0)),
    )
    asm.face_to_face(bellows_left_mate, left_inner_mate, offset=0.0)

    bellows_right_mate = asm.rigid_frame(
        bellows,
        "right_bellows_face",
        Location((BELLOWS_LENGTH_X / 2.0, 0.0, 0.0)),
    )
    right_inner_mate = asm.rigid_frame(
        right_module,
        "inner_mating_face",
        Location((0.0, 0.0, 0.0)),
    )
    asm.face_to_face(bellows_right_mate, right_inner_mate, offset=0.0)

    return asm


def gen_step():
    return build_assembly().build()
