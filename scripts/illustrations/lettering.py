# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools==4.69.1", "brotli==1.2.1", "skia-pathops==0.9.2"]
# ///
"""Draw the title letters, vary the outlines and pack as WOFF2."""

import math
import random
import sys

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

letters = {}


# Cap line y=0, x-height y=19 and baseline y=74
def draw(char, w, path):
    p = pathops.Path()
    parse_path(path, p.getPen())
    p.fillType = pathops.FillType.EVEN_ODD
    p.simplify()
    letters[char] = (w, p)


draw(
    "M",
    75,
    """M 3 74 Q 2 72 3.4 53 L 4 19 Q 4 10 5 1.1 L 17.5 .4 Q 19 .4 20.5 3.5 L 38.2 39 L 55.1 .9 Q 56 -.7 69 0 Q 70 1 70 7 L 71.4 73.1 Q 68.6 74 56.5 74 L 56 29.3 L 42.5 60 Q 39 61.8 32 61 L 18.2 32.1 L 17.4 73.6 Q 16 74.4 3 74 Z""",
)
draw(
    "i",
    23,
    """M 5 20 L 18 18.9 Q 19.1 19.1 18.8 25 L 18 73.3 L 5 74.2 Q 4 73.2 4.3 55 L 4.4 29 Z
M 4 11.2 Q 2.9 8.9 4.4 0 Q 6 -1.4 13.3 -1.1 Q 20 -1 19 5 L 18.5 12.4 Q 11 14 4 11.2 Z""",
)
draw(
    "n",
    52,
    """M 4 74 Q 3.1 63 4.2 19.5 L 16.7 19.1 L 17.8 25 C 25 16.2 44.1 12.7 47.2 30.3 Q 49.4 42.6 47.9 73.2 Q 44 74.3 34.2 73.8 L 33.8 39 Q 33.4 27 24.6 33 Q 21.8 35 18.4 40.4 L 18.1 73 Z""",
)
draw(
    "e",
    50,
    """M 46 49.3 Q 37 50.7 16.4 50.3 C 17.5 68.5 34 63.5 42.2 57.4 L 46.6 67 C 30.7 81.5 2.5 78.7 2.3 48.4 Q 2 21 24 18.5 C 44.1 16 49.3 32.2 46 49.3 Z
M 16.8 40.8 L 34.3 39.9 C 34 25 19 26 16.8 40.8 Z""",
)
draw(
    "c",
    46,
    """M 45 26.1 L 37.7 35.1 C 25 25.3 17.3 34.5 16.9 46.8 C 16 66 28.5 65.7 38.8 57.3 L 45.2 66.7 C 31.1 83 3 76.7 2.4 49.1 C 1 23 24.7 7.5 45 26.1 Z""",
)
draw(
    "r",
    39,
    """M 4.7 19.4 L 17.1 19 L 18.4 28 C 23 19.7 32.2 16.8 38.6 18.7 L 36.6 32.7 C 24 31.2 18.4 41 18.4 49.9 L 18 73.4 L 4.1 74 Q 3 55 4.7 19.4 Z""",
)
draw(
    "a",
    53,
    """M 35 23.1 L 35.9 19.3 L 48.3 19.1 Q 47.7 58 49.7 73.7 L 36.8 74.2 L 35.4 68 Q 29 75.1 20.2 75 C 6 74.8 -1.3 59.4 4.2 38.8 C 9.1 20.7 24.3 13.3 35 23.1 Z
M 34.1 36 C 26.6 25 16 35.1 16.5 52 C 17 65.1 25.6 66 34.1 52.7 Z""",
)
draw(
    "f",
    38,
    """M 9.3 74 Q 8.5 53 9.7 32 L 1 31.8 L 1.1 20 L 10 19.7 Q 12.2 -6.7 39.9 .2 L 38.4 11.1 Q 24.5 8.8 24 19.3 L 36 19.2 L 35.6 31.5 L 23.6 32 L 23.1 73.1 Z""",
)
draw(
    "t",
    38,
    """M 8.2 20 L 9.5 6.9 L 22.7 5.3 L 22.7 19.3 L 36.8 19.4 L 36.2 31.3 L 22.3 32 L 22.2 54 Q 21.7 65.2 34.9 60.6 L 37.8 71.8 C 22.1 78.6 8.6 75.7 8.3 58.4 L 8.1 32.3 L .9 31.8 L 1.1 20.6 Z""",
)
draw(
    "S",
    57,
    """M 54.5 10.8 L 45 20 Q 36.3 12 27.1 13 C 17 13.5 13.4 22.7 22.7 27.7 L 41.7 36.8 C 61.2 46.2 57.8 72.4 33 75 Q 13.6 77.1 .9 62.4 L 10.7 51.8 Q 23 65.5 35.1 60.3 C 41.7 57.4 40 51.5 32.5 47.7 Q 21.5 43.4 13.5 38 C -2.2 28.5 1.4 3 22.6 -.3 Q 42 -3.6 54.5 10.8 Z""",
)
draw(
    "o",
    52,
    """M 27.7 18.2 C 43.3 18.6 51 30.9 49.2 49.7 C 47.8 65.4 37.3 76.9 22.8 75.4 C 8.7 74.2 .5 62.1 2.9 43.9 C 4.9 27 14.8 17.1 27.7 18.2 Z M 27.2 31.2 C 17.4 30.3 11.6 60.8 24.7 62.2 C 36.6 63.3 39.4 31.2 27.2 31.2 Z""",
)
draw(
    "g",
    53,
    """M 35 23 L 36 19 L 49 19.2 L 48 67 C 47 92.7 27.6 102 3.6 89 L 8.7 77.7 C 25.7 87.9 34.5 81.3 34.2 66.8 C 24.3 77.2 1.7 76.6 2.6 49 C 2.9 27.9 18.2 9.1 35 23 Z M 34.7 36.3 C 25.6 24.1 16 36.9 16.7 51.1 C 17.4 64 27.7 62.2 34 50.7 Z""",
)
draw(
    "C",
    58,
    """M 57.3 12 L 46.9 21.7 C 36 6 19.7 14.9 18.1 36.4 C 16 62.5 33 67.6 47.7 52.1 L 57.6 61.6 C 36.5 85.8 1 77 2.9 39 C 4.7 -.1 37.5 -14.4 57.3 12 Z""",
)
draw(
    "l", 25, """M 5.2 .1 L 19.5 -.7 Q 18 42 19.2 73.6 L 5.2 74.4 Q 3.3 57.7 5.2 .1 Z"""
)
letters[" "] = (22, pathops.Path())


def build(output, slant=0, noise=0, spacing=0):
    random.seed(4114025)
    rng = random.uniform
    paths = {}
    metrics = {}
    mapping = {}
    font = FontBuilder(1000, isTTF=True)
    paths[".notdef"] = TTGlyphPen(None).glyph()
    metrics[".notdef"] = (400, 0)
    for ch, (w, p) in letters.items():
        name = "space" if ch == " " else ch
        mapping[ord(ch)] = name
        t = pathops.Path()
        if noise and w > 22:
            pen = t.getPen()
            prev = (0, 0)
            for kind, pts in p.segments:
                if kind == "lineTo":
                    x, y = prev
                    xx, yy = pts[-1]
                    length = math.hypot(xx - x, yy - y)
                    sections = max(2, round(length / 5.8))
                    for i in range(1, sections):
                        f = i / sections
                        pen.lineTo(
                            (
                                x * (1 - f) + xx * f + rng(-noise, noise),
                                y * (1 - f) + yy * f + rng(-noise, noise),
                            )
                        )
                getattr(pen, kind)(*pts)
                if pts:
                    prev = pts[-1]
        else:
            t = p
        pen = TTGlyphPen(None)
        trans = TransformPen(
            Cu2QuPen(pen, max_err=0.67, reverse_direction=True),
            (10, 0, -slant * 10, -10, 74 * slant * 10, 740 + rng(-9, 9)),
        )
        t.draw(trans)
        g = pen.glyph()
        g.recalcBounds(None)
        paths[name] = g
        metrics[name] = (round(w * 10 + spacing), g.xMin)
    font.setupGlyphOrder(list(paths))
    font.setupCharacterMap(mapping)
    font.setupGlyf(paths)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=800, descent=-200)
    font.setupNameTable(
        {
            "familyName": "Catalog Lettering",
            "styleName": "Regular",
            "uniqueFontIdentifier": "StorageCatalog:Lettering",
            "fullName": "Catalog Lettering",
            "psName": "CatalogLettering",
        }
    )
    font.setupOS2(
        sTypoAscender=800,
        sTypoDescender=-200,
        usWinAscent=800,
        usWinDescent=210,
        fsType=0,
    )
    font.setupPost()
    font.font.flavor = "woff2"
    # Keep reruns identical by fixing TrueType's creation and modification dates.
    font.font.recalcTimestamp = False
    font.font["head"].created = font.font["head"].modified = 3848515200
    font.save(output)


if __name__ == "__main__":
    build(sys.argv[1], slant=0.031, noise=0.64, spacing=13)
