# Brand source files

- `primetek-logo-orange-bg.png`, `primetek-logo-white.jpg`, `primetek-mark-*.png`: logo files supplied by PrimeTEK.
- `primetek-logo.svg`, `primetek-mark.svg`: earlier traced vectors.
- `photos/`: original photographs. `tools/images.py` turns them into the site's black-and-white set.
- `cutouts/eagle.webp`: the eagle from the 2026 company profile, turned to face the headline, with the PrimeTEK mark
  re-set in its eye so it reads the right way round. Used on the home page, PDF cover and share image.

The site uses compact vectors traced from the supplied files: `assets/img/logo/logo.svg` and
`assets/img/logo/mark.svg`. They take the text colour, so one file serves every background.

Colours: orange `#EF5B00`, ink `#0F0E0D`, white. Text on orange is ink, never white (contrast 5.6:1
against 3.4:1). Type follows the 2026 company profile: headings
tracked at -6%, text in DM Sans at -5%. The profile's heading face, TT Norms Pro Bold, needs a paid web licence, so the
site uses Figtree, the closest open match. To switch, change the "PrimeTEK Display" src in `src/site.css`. The 12° slant comes from the stem of the eagle P.
