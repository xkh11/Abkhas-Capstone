# Shaheen & Hurr — character artwork

The site's character images (`frontend/assets/characters/{shaheen,hurr}-{art,poster}.jpg`, `*-avatar.png`) are the
original Shaheen (peregrine) and Hurr (saker) photographs supplied by the team, processed into a painted, vintage-print
style: colour grade → oriented brush strokes (coarse → fine, finer only around the eyes/face) → canvas texture →
subtle 45° halftone (the same treatment as the landing hero).

Scripts: `art.py` (grading, halftone, calligraphy panels), `art3.py` (subtle halftone), `art4.py` (brush painting),
`make_assets.py` (exports the files). Calligraphy: Aref Ruqaa (OFL). The Shaheen source photo carries the
photographer's signature; keep it, and confirm usage rights before public release.

`js/characters.js` → `falconSVG(kind, {crop, state})` now returns this artwork (portrait → painting, avatar/icon →
round avatar; `thinking` adds a spinning gold ring). The older vector falcons remain available as `falconVectorSVG`.
