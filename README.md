## Website for Storage Catalog

Visit the live site at [storagecatalog.com](https://storagecatalog.com).

## Get the mod
https://modrinth.com/mod/archive-downloader

## Embed in another application

Archive file cards open schematics, worlds and saved sessions in Crea. An embedding app
can [override the viewer by file type](EMBED_API_DOCUMENTATION.md#viewer-buttons),
add import buttons, or control navigation, filters and themes.
The parent helper and TypeScript declarations are in `public/embed-api.js` and
`public/embed-api.d.ts`.

## Run the site locally

```sh
npm ci
npm run dev
```

The first run prepares the static catalog indexes and thumbnails. To refresh them later, run `npm run images`. Set `SKIP_PREVIEW_DOWNLOAD=1` to generate just the indexes and use the original image URLs when browsing designs.

The homepage reads its featured design, topic counts and dictionary links from the build snapshot. Focusing a search field warms the on-device search model. Typing a query refreshes search data.

`npm run build` exports the site to `out/`. Run `npm run test:catalog` and `npm run test:embed` to check search, links and the embed API.

See [Homepage illustrations](scripts/illustrations/README.md) to reproduce or verify the sorter, topic animations and lettering.
