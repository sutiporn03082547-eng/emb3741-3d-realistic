"""EMB3741 v9 data generator: 35 individual drawer bins + slides + fasteners.

Writes PARTS_v9.txt (CRLF) read by Sub BUILD_v9 in EMB3741_Drawers_v9.bas.
All numbers in mm. Positions come from CHECK_report_v9.txt (SolidWorks v7 model).

Part frames
  26_Shelf_Slides_5Bins : tray frame (same as 02_Tray_Assembly_1Row): X across,
                          Y up (tray floor top = 4), Z rear->front (front = 416)
  24_Bin_Drawer         : same frame, but centred on the bin column (X = 0)
  27_Fasteners_Fixed    : assembly frame (placed at assembly origin)
Line types
  B;id;r;g;b;x0,y0,z0;x1,y1,z1        axis-aligned box
  S;id;r;g;b;d;x0,y0,z0;x1,y1,z1      cylinder (dia d) from p0 to p1
"""
import math

COL_X = [-232, -116, 0, 116, 232]          # bin column centres (tray frame)
ZINC = (176, 178, 184)
BLACK = (45, 45, 48)
STEEL = (150, 152, 158)

out = []


def box(i, c, a, b):
    out.append("B;%s;%d;%d;%d;%s;%s" % (i, c[0], c[1], c[2], fmt(a), fmt(b)))


def cyl(i, c, d, a, b):
    out.append("S;%s;%d;%d;%d;%.2f;%s;%s" % (i, c[0], c[1], c[2], d, fmt(a), fmt(b)))


def fmt(p):
    return ",".join("%.2f" % v for v in p)


def add(p, v, k=1.0):
    return tuple(p[i] + v[i] * k for i in range(3))


# metric data: d, head dia, head h, washer dia, washer t, nut across-flats, nut h
M = {3: (3, 5.5, 2.4, 7, 0.5, 5.5, 2.4), 4: (4, 7.0, 2.8, 9, 0.8, 7, 3.2),
     5: (5, 8.5, 3.5, 10, 1.0, 8, 4.0), 6: (6, 10, 4.0, 12, 1.6, 10, 5.0)}


def screw(i, size, head_pt, axis, length, washer=True, nut_at=None, col=ZINC, big_washer=None):
    """head_pt = surface where the head (or washer) sits; axis = unit vector INTO the material."""
    d, dk, k, dw, tw, sw, m = M[size]
    p = head_pt
    if washer:
        wd = big_washer or dw
        cyl(i + "_W", col, wd, add(p, axis, -tw), p)
        p = add(p, axis, -tw)
    cyl(i + "_H", col, dk, add(p, axis, -k), p)                 # head
    cyl(i + "_S", col, d, head_pt, add(head_pt, axis, length))  # shank
    if nut_at is not None:                                      # nut face point on far side
        cyl(i + "_N", col, sw * 1.12, nut_at, add(nut_at, axis, m))


def csk(i, size, face_pt, axis, length, col=ZINC):
    """countersunk screw: head flush in the part (shown 0.4 proud), shank into axis."""
    d, dk = M[size][0], M[size][0] * 2
    cyl(i + "_H", col, dk, add(face_pt, axis, -0.4), add(face_pt, axis, 0.0001 + 0.6))
    cyl(i + "_S", col, d, add(face_pt, axis, 0.6), add(face_pt, axis, length))


# ------------------------------------------------------------------ shelf part
SLIDE_Y = (25.0, 42.0)          # 17 mm tall mini ball-bearing slide
SLIDE_Z = (100.0, 400.0)        # 300 mm long, closed position
OUT_T = 5.0                     # outer member thickness (fixed to pocket wall)
POCKET_HALF = 55.0              # pocket = 110 wide (Cut-Extrude1..5)
out.append("PART;26_Shelf_Slides_5Bins")
for ci, cx in enumerate(COL_X, 1):
    for side in (-1, 1):
        wall = cx + side * POCKET_HALF               # pocket wall face
        inner = wall - side * OUT_T
        x0, x1 = sorted((inner, wall))
        sid = "SL%d%s" % (ci, "L" if side < 0 else "R")
        box(sid, ZINC, (x0, SLIDE_Y[0], SLIDE_Z[0]), (x1, SLIDE_Y[1], SLIDE_Z[1]))
        for zi, z in enumerate((130, 250, 370), 1):  # 3x M4x6 countersunk into divider wall
            csk("%s_M4_%d" % (sid, zi), 4, (inner, sum(SLIDE_Y) / 2, z), (side, 0, 0), OUT_T + 1)
    # XG07C lock: 5 mounting holes (from lock part, r=2.2 -> M4), lock at tray (cx, 4, 7)
    for hi, (hx, hz) in enumerate(((22, 10), (-22, 10), (0, 36), (22, 62), (-22, 62)), 1):
        screw("LK%d_M4_%d" % (ci, hi), 4, (cx + hx, 19.0, 7 + hz), (0, -1, 0), 10, washer=False)
# shelf to cart side wall: 2x M5x16 each side through tray wall + rail + cart wall
for side in (-1, 1):
    for zi, z in enumerate((60, 340), 1):
        screw("SH%s_M5_%d" % ("L" if side < 0 else "R", zi), 5, (side * 293.5, 35.0, z), (side, 0, 0), 16)
out.append("END")

# ------------------------------------------------------------------ bin part
BIN_BODY = "BIN"
BLUE = (38, 92, 160)
GREY = (215, 220, 226)
out.append("PART;24_Bin_Drawer")
hw = 45.5                                   # bin outer half width (91 wide)
y0, y1, zb, zf = 6.0, 62.0, 96.0, 400.0
t = 2.0
box("BIN_BOTTOM", GREY, (-hw, y0, zb), (hw, y0 + t, zf))
box("BIN_SIDE_L", GREY, (-hw, y0 + t, zb), (-hw + t, y1, zf))
box("BIN_SIDE_R", GREY, (hw - t, y0 + t, zb), (hw, y1, zf))
box("BIN_BACK", GREY, (-hw + t, y0 + t, zb), (hw - t, y1, zb + t))
box("BIN_FRONT", BLUE, (-54, y0, zf), (54, 63.0, 412.0))           # front panel 108 x 57 x 12
box("BIN_HANDLE_POST_L", BLACK, (-30, 47, 412), (-24, 55, 415))
box("BIN_HANDLE_POST_R", BLACK, (24, 47, 412), (30, 55, 415))
box("BIN_HANDLE_BAR", BLACK, (-30, 47, 415), (30, 55, 416))
box("BIN_LABEL", (250, 250, 250), (-22, 22, 412), (22, 38, 412.6))   # ID label plate
# inner slide members (move with the bin)
for side in (-1, 1):
    x0, x1 = sorted((side * (hw + 0.5), side * (hw + 0.5 + 3.5)))
    sid = "BSL%s" % ("L" if side < 0 else "R")
    box(sid, ZINC, (x0, SLIDE_Y[0] + 2, SLIDE_Z[0]), (x1, SLIDE_Y[1] - 2, SLIDE_Z[1]))
    xo = side * (hw + 0.5 + 3.5)
    for zi, z in enumerate((140, 250, 360), 1):       # 3x M4x6 countersunk into bin side wall
        csk("%s_M4_%d" % (sid, zi), 4, (xo, sum(SLIDE_Y) / 2, z), (-side, 0, 0), 6)
# handle screws from inside the front panel
for side in (-1, 1):
    screw("HDL_M4_%s" % ("L" if side < 0 else "R"), 4, (side * 27, 51.0, 400.0), (0, 0, 1), 14, washer=False, col=BLACK)
out.append("END")

# ------------------------------------------------------------------ fixed fasteners (assembly frame)
out.append("PART;27_Fasteners_Fixed")
# Delta bracket 22: 4 holes dia 9 at Y 188.7 (MASTER: M4) -> M4 + big washer 12
for i, (x, z) in enumerate(((71, 42), (71, 112), (272, 42), (272, 112)), 1):
    screw("DELTA_M4_%d" % i, 4, (x, 188.7, z), (0, -1, 0), 12, big_washer=12)
# EcoFlow bracket 21: 4 holes dia 6.6 at Y 188 (MASTER: M5)
for i, (x, z) in enumerate(((282, 190), (282, 382), (70, 382), (70, 190)), 1):
    screw("ECO_M5_%d" % i, 5, (x, 188.0, z), (0, -1, 0), 12, big_washer=12)
# Board sub-plate 23: 4 holes dia 6.6 -> M6
for i, (x, z) in enumerate(((28, 48), (28, 378), (-280, 378), (-280, 48)), 1):
    screw("PLATE_M6_%d" % i, 6, (x, 188.0, z), (0, -1, 0), 12)
# DIN rails TS35 (3): rail-end screws in sub-plate holes at Z 42 / 384 -> M5 pan in the rail channel
for i, x in enumerate((-245, -125, -5), 1):
    for j, z in enumerate((42, 384), 1):
        screw("DIN%d_M5_%d" % (i, j), 5, (x, 207.0, z), (0, -1, 0), 10, washer=False)
# Fuse box CS664A2: 4 holes dia 4.8 (Y 206..224) -> M4x25
for i, (x, z) in enumerate(((-41, 46), (31, 46), (-41, 168), (31, 168)), 1):
    screw("FUSE_M4_%d" % i, 4, (x, 224.0, z), (0, -1, 0), 25)
# Wire ducts 25x25 (2): 3x M4 in the duct floor
for i, x in enumerate((-185, -65), 1):
    for j, z in enumerate((60, 212, 365), 1):
        screw("DUCT%d_M4_%d" % (i, j), 4, (x, 207.5, z), (0, -1, 0), 10)
# Fan 80 mm: 4 holes dia 4.4, counterbore ends at Z 40, cart wall holes Z 0..15 -> M4x45 + nut
for i, (x, y) in enumerate(((-185.75, 329.25), (-114.25, 329.25), (-185.75, 400.75), (-114.25, 400.75)), 1):
    screw("FAN_M4_%d" % i, 4, (x, y, 40.0), (0, 0, -1), 45, washer=False, nut_at=(x, y, -0.01))
# C14 inlet: 2 holes dia 3.6 (open end Y 291) -> M3x10
for i, x in enumerate((249, 237), 1):
    screw("C14_M3_%d" % i, 3, (x, 291.0, -23.0), (0, 1, 0), 10, washer=False)
# Barcode scanner stand: 4x M4 through base disc (top Y 1120) into deck
for i in range(4):
    a = math.radians(45 + 90 * i)
    screw("SCAN_M4_%d" % (i + 1), 4, (290 + 45 * math.cos(a), 1120.0, 130 + 45 * math.sin(a)), (0, -1, 0), 20)
# AIO VESA 100x100: AIO holes (+-50, 1385.2+-50, Z30..38); arm plate Z 22..30 -> M4x12 from arm side
for i, (x, y) in enumerate(((-50, 1335.2), (50, 1335.2), (-50, 1435.2), (50, 1435.2)), 1):
    screw("VESA_M4_%d" % i, 4, (x, y, 22.0), (0, 0, 1), 12, col=BLACK)
out.append("END")

with open("PARTS_v9.txt", "w", newline="\r\n") as f:
    f.write("# EMB3741 v9 parts data (mm) - generated by gen_v9.py\n")
    f.write("\n".join(out) + "\n")
print(len(out), "lines")
