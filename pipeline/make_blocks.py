"""Generate Metris blocks: the Tetris tetrominoes with every cell replaced by a character's head.

One sheet per character. Add a new character by dropping its art in `sources/` and adding an
entry to CHARACTERS below.

Paths are resolved relative to this file, so it runs the same from any working directory:
  sources/            <- input art (referenced by CHARACTERS[*]["src"])
  ../assets/heads/     <- game-consumed head sprites ({name}_head.png)
  reference/           <- eyeball-only preview sheets (metris_blocks_{name}.png)
"""

from collections import deque
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
SOURCES = HERE / "sources"                       # input art
HEADS_OUT = HERE.parent / "assets" / "heads"     # what the p5 game loads
REFERENCE_OUT = HERE / "reference"               # preview sheets, not used by the game

CELL = 96          # rendered size of one tetromino cell
PAD = 28           # padding around the whole sheet
GAP = 40           # gap between pieces
OVERSIZE = 1.10    # heads render slightly larger than their cell so neighbours touch
BORDER = 6         # edge band seeded as sure-background when cutting from a scene


# --------------------------------------------------------------------------- cutouts

def cut_flat_background(path, light_above=150):
    """For flat sticker art on a light background: flood-fill the background away."""
    img = Image.open(path).convert("RGB")
    a = np.asarray(img).astype(int)
    h, w, _ = a.shape

    light = a.min(axis=2) > light_above
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if light[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if light[y, x]:
                bg[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and light[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    rgb = np.asarray(img)
    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # Keep only the largest opaque island. A dark frame or scan border around the art is
    # never light, so the flood fill can't reach it — it survives as a ring that pins the
    # crop box to the full image. Dropping all but the biggest blob discards it (and stray
    # specks) while leaving the head, which is always the largest.
    n, lab, stats, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), 8)
    if n > 1:
        biggest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        alpha = np.where(lab == biggest, alpha, 0).astype(np.uint8)
    return rgb, alpha


def strip_outline(rgb, alpha, dark_below=95, max_shave=24):
    """Erase a dark ink outline by shaving the silhouette inward until its rim is no longer dark.

    Shaving from the edge (rather than flood-filling dark pixels) is what keeps interior
    features intact: the mustache and eyebrows touch the outline, so a flood fill leaks
    straight into them and eats them.
    """
    dark = rgb.max(axis=2) < dark_below
    shaved = alpha.copy()
    for _ in range(max_shave):
        rim = cv2.subtract(shaved, cv2.erode(shaved, np.ones((3, 3), np.uint8)))
        rim_px = rim > 0
        if not rim_px.any() or dark[rim_px].mean() < 0.25:
            break  # the rim is mostly colour now, so the ink ring is gone
        shaved = cv2.erode(shaved, np.ones((3, 3), np.uint8), iterations=1)
    return cv2.erode(shaved, np.ones((3, 3), np.uint8), iterations=1)  # anti-aliased fringe


def load_precut(path):
    """For art that is already cut out to a transparent PNG: trust its own alpha as the mask.

    No cutting needed — finish() still crops the transparent margin and squares it, so the
    game (which draws every head into a square cell) doesn't stretch it.
    """
    a = np.asarray(Image.open(path).convert("RGBA"))
    return a[..., :3].copy(), a[..., 3].copy()


def despill(rgb, headroom=6):
    """Remove the green the background bleeds into the rim of the silhouette.

    Nothing on these characters is green, so clamping G to the neutral level implied by R
    and B kills the halo while leaving the red cap and the skin alone. Widening the erode
    or inpainting over the rim also removes it, but both smear the edge shading.
    """
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    return np.dstack([r, np.minimum(g, (r + b) // 2 + headroom), b]).astype(np.uint8)


def cut_from_scene(path, rect, feather=5):
    """For a photo/render on a busy background: GrabCut inside a hand-picked head box.

    The box alone is not enough: a white mushroom cap against blown-out white bokeh has no
    edge to find, so GrabCut swallows the background. Seeding by colour supplies the
    boundary that luminance does not — foliage and sky are out, warm tones are in.
    """
    img = cv2.imread(path)
    x0, y0, x1, y1 = rect
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    out_cue = (g - r > 8) | (b - r > 8)                        # foliage, sky, blue props
    out_cue |= (rgb.min(axis=2) > 228) & (b >= r - 2)          # blown-out bokeh
    in_cue = (r - b > 12) & (rgb.max(axis=2) > 60)             # red cap, skin, warm white
    in_cue |= (rgb.max(axis=2) < 70) & (abs(r - b) < 25)       # eyes and mouth, but not the vest

    # Seed by mask rather than by rect alone: a rect-only init treats everything near the box
    # edge as probable background, which eats features that sit close to it (Toad's chin).
    mask = np.full(img.shape[:2], cv2.GC_PR_BGD, np.uint8)
    mask[y0:y1, x0:x1] = cv2.GC_PR_FGD
    mask[out_cue] = cv2.GC_PR_BGD
    mask[in_cue] = cv2.GC_PR_FGD

    # Only the eroded cores become hard seeds, so speckle along the cues cannot pin the model.
    k = np.ones((7, 7), np.uint8)
    mask[cv2.erode(out_cue.astype(np.uint8) * 255, k, iterations=2) > 0] = cv2.GC_BGD
    mask[cv2.erode(in_cue.astype(np.uint8) * 255, k, iterations=2) > 0] = cv2.GC_FGD
    cv2.ellipse(mask, ((x0 + x1) // 2, (y0 + y1) // 2),
                ((x1 - x0) // 4, (y1 - y0) // 4), 0, 0, 360, cv2.GC_FGD, -1)
    mask[:BORDER, :] = mask[-BORDER:, :] = cv2.GC_BGD
    mask[:, :BORDER] = mask[:, -BORDER:] = cv2.GC_BGD

    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
    m = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

    # Nothing outside the head box survives — that is what keeps the body out.
    box = np.zeros_like(m)
    box[y0:y1, x0:x1] = 255
    m = cv2.bitwise_and(m, box)

    k = np.ones((5, 5), np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k, iterations=1)    # drop specks and spikes
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k, iterations=2)   # close nicks in the edge

    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:
        m = np.where(lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)

    ff = m.copy()
    cv2.floodFill(ff, np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8), (0, 0), 255)
    m = m | cv2.bitwise_not(ff)  # fill interior holes

    # Blur-then-threshold rounds off the stair-steps GrabCut leaves along a soft edge.
    m = np.where(cv2.GaussianBlur(m, (0, 0), 3) > 127, 255, 0).astype(np.uint8)

    m = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=1)   # bite off background fringe
    alpha = cv2.GaussianBlur(m, (feather, feather), 0)
    return despill(rgb.astype(np.uint8)), alpha


def finish(rgb, alpha, pad_ratio=0.04):
    """Tight-crop to the silhouette, then pad to a square so heads scale consistently."""
    img = Image.fromarray(np.dstack([rgb, alpha]), "RGBA").crop(
        Image.fromarray(alpha).getbbox())
    side = int(max(img.size) * (1 + pad_ratio * 2))
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    square.alpha_composite(img, ((side - img.width) // 2, (side - img.height) // 2))
    return square


# ------------------------------------------------------------------------ characters

CHARACTERS = {
    # Hand-cut to a transparent PNG, so the pipeline just squares it and rebuilds the sheet —
    # src is the game sprite itself, and the write-back is idempotent. (The flat sticker art
    # this replaced used cut_flat_background + strip_outline; that strategy stays available for
    # future flat-art characters — see cut_flat_background / strip_outline above.)
    "mario": dict(
        src=str(HEADS_OUT / "mario_head.png"),
        cut=load_precut,
    ),
    # Already hand-cut to a transparent PNG, so the pipeline just squares it and rebuilds the
    # sheet — src is the game sprite itself, and the write-back is idempotent. (The 3D render
    # this replaced used cut_from_scene; that strategy stays available for future characters.)
    "toad": dict(
        src=str(HEADS_OUT / "toad_head.png"),
        cut=load_precut,
    ),
    # Hand-cut to a transparent PNG, same as mario/toad — squared in place, sheet rebuilt.
    "luigi": dict(
        src=str(HEADS_OUT / "luigi_head.png"),
        cut=load_precut,
    ),
    # Flat art on a plain white background — flood-fill the background away. Unlike the old
    # flat Mario sticker, Bowser has no black ink ring, so no strip_outline: shaving the rim
    # would just eat the yellow snout and horns.
    "bowser": dict(
        src=str(SOURCES / "bowser_head.jpg"),
        cut=cut_flat_background,
    ),
}

# (name, cells as (col, row)) — the standard tetrominoes, as in tetris_examples.jpg
PIECES = [
    ("O", [(0, 0), (1, 0), (0, 1), (1, 1)]),
    ("I", [(0, 0), (0, 1), (0, 2), (0, 3)]),
    ("L", [(0, 0), (0, 1), (0, 2), (1, 2)]),
    ("T", [(1, 0), (0, 1), (1, 1), (2, 1)]),
    ("S", [(1, 0), (2, 0), (0, 1), (1, 1)]),
]


# ---------------------------------------------------------------------------- sheet

def build_sheet(head):
    widths = [max(c for c, _ in cells) + 1 for _, cells in PIECES]
    heights = [max(r for _, r in cells) + 1 for _, cells in PIECES]
    rows_tall = max(heights)

    sheet_w = PAD * 2 + sum(w * CELL for w in widths) + GAP * (len(PIECES) - 1)
    sheet_h = PAD * 2 + rows_tall * CELL + GAP + CELL  # pieces + single-block row
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))  # transparent: game-ready

    px = max(1, int(CELL * OVERSIZE))
    cell = head.resize((px, px), Image.LANCZOS)
    off = (CELL - px) // 2  # re-center the oversized head on its cell

    def place(cx, cy):
        sheet.alpha_composite(cell, (cx + off, cy + off))

    x = PAD
    for (name, cells), pw, ph in zip(PIECES, widths, heights):
        base_y = PAD + (rows_tall - ph) * CELL  # bottom-align, like the reference
        # Top rows first, so lower heads overlap onto them like stacked puyos.
        for c, r in sorted(cells, key=lambda cr: cr[1]):
            place(x + c * CELL, base_y + r * CELL)
        # Lone block underneath, centered under the piece.
        place(x + (pw * CELL - CELL) // 2, PAD + rows_tall * CELL + GAP)
        x += pw * CELL + GAP

    return sheet


def main():
    HEADS_OUT.mkdir(parents=True, exist_ok=True)
    REFERENCE_OUT.mkdir(parents=True, exist_ok=True)
    for name, spec in CHARACTERS.items():
        if not Path(spec["src"]).exists():
            print(f"{name}: skipped — source art not found at {spec['src']}")
            continue
        head = finish(*spec["cut"](spec["src"]))
        head_path = HEADS_OUT / f"{name}_head.png"
        sheet_path = REFERENCE_OUT / f"metris_blocks_{name}.png"
        head.save(head_path)
        build_sheet(head).save(sheet_path)
        print(f"{name}: {head_path} {head.size} -> {sheet_path}")


if __name__ == "__main__":
    main()
