# Homepage illustrations

These are offline drawing tools. The site uses the checked-in WebP files and a small WOFF2 font. You can build and run the site without installing these tools.

## Redraw the artwork

Run from the repository root with Node.js 22.14 or newer, npm, and uv. The Python scripts declare their own dependencies. To use an existing Python environment instead, set `PYTHON` to its interpreter and install the packages pinned at the top of each Python file.

```sh
npm ci --prefix scripts/illustrations
npm --prefix scripts/illustrations run render
npm --prefix scripts/illustrations run verify
```

`verify` tests the components’ directions, then draws into a temporary directory and compares every output byte for byte. It exits with a nonzero status if any file is missing or differs. Native graphics libraries can produce small differences between platforms. The original renders were made on macOS.

To redraw one group, pass `-- --only` followed by `lettering`, `subjects`, `jukebox`, or `sorter` to either command. Only the sorter needs an archive download. After installing the dependencies, you can also use the original file offline.

```sh
npm --prefix scripts/illustrations run render -- --only sorter --schematic /path/to/MF005_Tiny_SlotRes_MIS_Wall_Fixed.litematic
```

## Editing the drawings

- `schematic.py` reads the [MF005 wall by OmLedu and Christone](https://github.com/Storage-Catalog/Archive/tree/main/Archive/MF_multi-item-filters/MF005_Simple_Slot-Reservation_MIS). Both local files and downloads must match the archive attachment's pinned SHA-256 digest. The reader emits the block palette and positions in memory.
- `pen.mjs` draws seeded ink strokes, material textures, and hatching. `sorter.mjs` uses the wall's block states to draw the storage, routing, and clock layers twice. Both palettes share the daylight crop. `components/home/plates.json` records the dimensions and offsets used by the homepage.
- `shadow.mjs` projects the same block geometry onto the glass plane under two soft light sources. The scene uses a 54° azimuth and 23° elevation. If you move the camera, update the projection and origin in `app/styles/home.css` too. The glass tile itself is hand-authored SVG in `public/world/glass.svg`.
- `subjects.mjs` draws the six archive topics with the same geometry and pen marks in both themes. Each palette has one row of stills and six eight-frame strips for hover and keyboard focus. Dark files use the `-dark.webp` suffix. The sheet order matches the subjects in `app/page.tsx`. Keep the frame count in sync with the CSS in `app/styles/home.css`.
- `jukebox.mjs` draws both cabinets for Weekly classes & events and a shared record with a transparent center. The label picks up the recording's color in CSS. Keep `.jukebox-slot` in `app/styles/home.css` aligned with the cabinet's projection and slot center when changing the camera.
- `lettering.py` holds the pen outlines for the title. The font contains only the letters in “Minecraft Storage Catalog”.
