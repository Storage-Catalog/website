# /// script
# requires-python = ">=3.12"
# dependencies = ["nbtlib==2.0.4", "numpy==2.5.5"]
# ///
"""Decode the block states in the MF005 wall, omitting inventory and player data."""

import gzip
import hashlib
import io
import json
import sys
from pathlib import Path
from urllib.request import urlopen

import nbtlib

# Simple Slot-Reservation MIS by OmLedu and Christone. Pin the attachment
# digest from the archive so a newer schematic cannot silently shift the plates.
URL = (
    "https://raw.githubusercontent.com/Storage-Catalog/Archive/refs/heads/main/"
    "Archive/MF_multi-item-filters/MF005_Simple_Slot-Reservation_MIS/attachments/"
    "MF005_Tiny_SlotRes_MIS_Wall_Fixed.litematic"
)
DIGEST = "4138fc9cfd1f7402b998df0c2e9043efce3a6aab99ba16f0d79871869ec8ef9b"


def read_wall(data):
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise ValueError("The attachment does not match the pinned MF005 schematic.")
    nbt = nbtlib.File.parse(io.BytesIO(gzip.decompress(data)))
    (region,) = nbt["Regions"].values()
    width, height, depth = (abs(int(region["Size"][axis])) for axis in "xyz")
    palette = [
        {
            "name": str(block["Name"]).removeprefix("minecraft:"),
            **{k: str(v) for k, v in block.get("Properties", {}).items()},
        }
        for block in region["BlockStatePalette"]
    ]
    # Litematica packs the palette indices across 64-bit word boundaries,
    # with X varying fastest, followed by Z and finally Y.
    bits = max(2, (len(palette) - 1).bit_length())
    packed = int.from_bytes(region["BlockStates"].astype("<u8").tobytes(), "little")
    mask = (1 << bits) - 1
    indices = [(packed >> (i * bits)) & mask for i in range(width * height * depth)]
    return {"size": [width, height, depth], "palette": palette, "indices": indices}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        source = Path(sys.argv[1]).read_bytes()
    else:
        with urlopen(URL, timeout=20) as response:
            source = response.read()
    json.dump(read_wall(source), sys.stdout)
