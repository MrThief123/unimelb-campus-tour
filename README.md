# Elm & Sandstone

An unofficial, stylised autumn walk (or ride) through the University of Melbourne's Parkville campus, in the browser.
Not affiliated with or endorsed by the University of Melbourne.

```
npm install
node tools/serve.mjs 8123     # play locally at http://127.0.0.1:8123
node tools/check.mjs          # build dist/ and boot-test it
node tools/playtest.mjs       # drive the live game with keyboard and touch input
```

`dist/` is a static site; any static host works (GitHub Pages: publish the contents of `dist/`).

## Layout
- `DESIGN.md`: the agreed brief. `LANDMARKS.md`: rules for building a landmark.
- `src/landmarks/`: one file per landmark. `src/kit.js`: the geometry kit they use.
- `tools/build_world.py`: bakes `data/world.json` and `data/height.bin` (run `tools/fetch_dem.py` first).
- `tools/snap.mjs`: headless snapshots for comparing against photos.

## Credits and licences
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. `data/world.json` is a
  derived database and is also under the ODbL.
- Elevation: Terrain Tiles on AWS Open Data (Mapzen/Tilezen; SRTM and other public sources),
  [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- [three.js](https://threejs.org), MIT.
- Landmarks were modelled by eye from publicly viewable photos and aerial imagery (Esri World Imagery, for plan and
  roof layout). No photos, textures or third-party models are included.
