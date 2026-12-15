# University of Melbourne simulator: design answers

Step 0 of the campus-simulator skill is answered. Don't ask these again.

1. Campus: Parkville
2. Landmarks, most important first: Old Quadrangle (Old Quad), Old Arts Building (Clock Tower), Wilson Hall,
   Baillieu Library, South Lawn, Arts West, Glyn Davis Building (Melbourne School of Design), Ian Potter Museum of Art,
   Union House, Redmond Barry Building, Elisabeth Murdoch Building, John Medley Building, Grainger Museum,
   Gatekeeper's Cottage, Sidney Myer Asia Centre, Old Engineering Building, Old Geology Building, University House
3. Look and feel (verbatim): "A warm, distinctly autumnal collegiate aesthetic, with rich golden and burnt-orange
   foliage, deep reds, earthy browns and muted sandstone tones. Historic Gothic Revival architecture, grand heritage
   buildings, ornate stone facades, archways and cobblestone pathways framed by towering deciduous trees. Soft
   golden-hour sunlight filters through the autumn canopy, casting long shadows and creating a nostalgic, romantic
   academic atmosphere. Think old-world European university charm, cosy, timeless and slightly cinematic."
4. Player: walk and ride a bicycle
5. Signature mechanic: none given
6. Phones: yes
7. Host: none given; GitHub Pages suggested
Also: newer buildings are modelled as they are today (Wilson Hall is the post-1952-fire building).

## Confirmed with the user (14 Dec 2026)

- Origin (world 0,0,0): South Lawn, LAT0 -37.79871, LON0 144.96020.
- Bounds (S, W, N, E): -37.8050, 144.9525, -37.7915, 144.9665.
- Union House: model Building 130 (OSM way 22952317) closed, as it last stood.
- Gatekeeper's Cottage = OSM "Gatekeeper's Lodge" (Building 187, way 23766867). Assumed.

## Reading of the look (as built)
- Palette (`src/palette.js`): sandstone #d2b183 / #e4cb9f / #a8865c, red brick #9c4b32, brown brick #8a5b41, slate
  #565360, paving #b09a7e, autumn lawn #8b8a3e. Foliage: gold, amber, burnt orange, deep red, muted gum green.
- Light: two-tone sun with hue-keeping shade, fog to the horizon colour, default time 16.6 (mid April golden hour).
- Mood: warm, cosy, slightly cinematic: fallen and falling leaves, streaked evening cloud, soft vignette.
- Name: "Elm & Sandstone" (working title). One serif font, cream text, brown panels.
- Signature mechanic: none given.
- Devices: desktop and phone. Host: GitHub Pages (suggested, not yet deployed).

## Added after first review
Building 189 and the amphitheatre, Student Pavilion, Arts & Cultural Building, Peter Hall, Chemistry (both wings),
University Oval, Beaurepaire Centre, Nona Lee Sports Centre. Mapped stairways are modelled campus-wide.

Third pass: Building 168 and the ERC, David Caro, Electrical Engineering, Old Metallurgy, Alan Gilbert, Law,
the System Garden, stair levels and styles, grounds detail between buildings, track lanes, the welcome sign.

Fourth pass, from side-by-side Street View photos: South Lawn raised on its car park deck with its flights, the
Professors Walk garden, the Old Arts west entrance, the Old Quadrangle south arches and the Tin Alley lawn. Also
the 1888 Building, 757 Swanston Street, Building 125 and the Engineering Workshops.

Fifth pass: Wilson Avenue, the Raymond Priestley Building and its forecourt, the Baldwin Spencer Building and North
Lawn, the Medical Building, the south face of the Glyn Davis Building, Old Agriculture, the tennis and netball courts,
Parkville Station and the Welcome Garden, and University Square with FBE, The Spot, the Business School and
Graduate House.

Sixth pass: carriageways as geometry with kerbs, lane lines and crossings; Building 161, Chemical, Infrastructure and
Mechanical Engineering, and the four BioSciences buildings.
