"""
Vettd Logo Generator — Crystalline Certainty (Refined)
A geometric shield-checkmark mark with lavender-to-indigo gradient.
Refinement pass: tighter proportions, smoother gradient, more elegant shield taper.
"""

from PIL import Image, ImageDraw, ImageFilter
import math

SIZE = 2048
FINAL = 512
CENTER = SIZE // 2

LAVENDER = (124, 92, 252)      # #7C5CFC
INDIGO = (165, 180, 252)       # #a5b4fc
DEEP_VIOLET = (100, 72, 220)   # mid-tone for richer gradient

def lerp_color(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))

def ease_in_out(t):
    return t * t * (3 - 2 * t)

img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# === SHIELD GEOMETRY (refined proportions) ===
shield_top = int(SIZE * 0.10)
shield_bottom = int(SIZE * 0.90)
shield_left = int(SIZE * 0.14)
shield_right = int(SIZE * 0.86)
shield_mid_y = int(SIZE * 0.58)  # transition point
shield_cx = CENTER
corner_radius = int(SIZE * 0.065)

# Draw shield with smooth gradient
for y in range(shield_top, shield_bottom + 1):
    t = (y - shield_top) / (shield_bottom - shield_top)

    # Two-stop gradient: indigo -> deep violet -> lavender
    if t < 0.5:
        color = lerp_color(INDIGO, DEEP_VIOLET, ease_in_out(t * 2))
    else:
        color = lerp_color(DEEP_VIOLET, LAVENDER, ease_in_out((t - 0.5) * 2))

    if y <= shield_mid_y:
        # Straight sides with very subtle inward taper
        taper = 1.0 - (y - shield_top) / (shield_mid_y - shield_top) * 0.015
        half_w = (shield_right - shield_cx) * taper
        left = int(shield_cx - half_w)
        right = int(shield_cx + half_w)
    else:
        # Elegant converging curve to bottom point
        progress = (y - shield_mid_y) / (shield_bottom - shield_mid_y)
        # Smooth cubic ease for elegant taper
        curved = progress ** 1.6
        half_w = (shield_right - shield_cx) * (1 - curved)
        left = int(shield_cx - half_w)
        right = int(shield_cx + half_w)

    if left < right:
        draw.line([(left, y), (right, y)], fill=(*color, 255), width=1)

# Round top-left corner
for y in range(shield_top, shield_top + corner_radius):
    for x in range(shield_left, shield_left + corner_radius):
        dx = x - (shield_left + corner_radius)
        dy = y - (shield_top + corner_radius)
        if dx * dx + dy * dy > corner_radius * corner_radius:
            img.putpixel((x, y), (0, 0, 0, 0))

# Round top-right corner
for y in range(shield_top, shield_top + corner_radius):
    for x in range(shield_right - corner_radius, shield_right):
        dx = x - (shield_right - corner_radius)
        dy = y - (shield_top + corner_radius)
        if dx * dx + dy * dy > corner_radius * corner_radius:
            img.putpixel((x, y), (0, 0, 0, 0))

# === CHECKMARK ===
check_weight = int(SIZE * 0.070)

# Slightly adjusted check proportions for optical balance within shield
cx_start = int(SIZE * 0.28)
cy_start = int(SIZE * 0.48)
cx_mid = int(SIZE * 0.44)
cy_mid = int(SIZE * 0.64)
cx_end = int(SIZE * 0.72)
cy_end = int(SIZE * 0.31)

check_color = (255, 255, 255, 255)

def draw_thick_line(draw, x1, y1, x2, y2, thickness, color):
    angle = math.atan2(y2 - y1, x2 - x1)
    perp = angle + math.pi / 2
    dx = math.cos(perp) * thickness / 2
    dy = math.sin(perp) * thickness / 2
    points = [
        (x1 + dx, y1 + dy),
        (x1 - dx, y1 - dy),
        (x2 - dx, y2 - dy),
        (x2 + dx, y2 + dy),
    ]
    draw.polygon(points, fill=color)
    r = thickness // 2
    draw.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=color)
    draw.ellipse([x2 - r, y2 - r, x2 + r, y2 + r], fill=color)

# Left leg
draw_thick_line(draw, cx_start, cy_start, cx_mid, cy_mid, check_weight, check_color)
# Right leg
draw_thick_line(draw, cx_mid, cy_mid, cx_end, cy_end, check_weight, check_color)
# Clean vertex join
r = check_weight // 2
draw.ellipse([cx_mid - r, cy_mid - r, cx_mid + r, cy_mid + r], fill=check_color)

# === SUBTLE HIGHLIGHT along top-left for depth ===
highlight = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
h_draw = ImageDraw.Draw(highlight)
for y in range(shield_top + corner_radius, shield_mid_y):
    progress = (y - shield_top - corner_radius) / (shield_mid_y - shield_top - corner_radius)
    alpha = int(25 * (1 - progress))
    strip_w = int(SIZE * 0.03)
    h_draw.line([(shield_left + 8, y), (shield_left + strip_w, y)],
                fill=(255, 255, 255, alpha))

img = Image.alpha_composite(img, highlight)

# === DOWNSCALE ===
img = img.resize((FINAL, FINAL), Image.LANCZOS)

output_path = "/Users/bertomill/agentic-product-engineer-hackathon/instruct-review/public/vettd-logo.png"
img.save(output_path, 'PNG')
print(f"Logo saved to {output_path}")

favicon = img.resize((64, 64), Image.LANCZOS)
favicon.save("/Users/bertomill/agentic-product-engineer-hackathon/instruct-review/public/vettd-favicon.png", 'PNG')
print("Favicon saved")

# Also save a version for the sidebar (32x32)
sidebar_icon = img.resize((32, 32), Image.LANCZOS)
sidebar_icon.save("/Users/bertomill/agentic-product-engineer-hackathon/instruct-review/public/vettd-icon-32.png", 'PNG')
print("Sidebar icon saved")
