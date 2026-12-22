# Work media drop-in guide

Each project has a folder under `public/work/<slug>/`. Replace the placeholder
files (`.svg`) with your final assets using the **same file name and path** so
no code change is needed, or update the `src` value in the matching JSON entry
under `src/content/work/<slug>.json`.

## Slugs

- `tomanote`
- `av-seguros-real`
- `vera`
- `joyeria-londres`
- `kajja`

## Expected files per project

| Field | Purpose | Suggested format | Suggested size |
| --- | --- | --- | --- |
| `coverMedia.src` | Card / listing thumbnail | `.webp` | 1200 x 800 px |
| `showcaseMedia.src` | Hero media on the case study | `.mp4`, `.webm`, `.gif` or `.webp` | 1920 x 1080 px (video) / 1600 x 900 px (image) |
| `showcaseMedia.poster` | Poster image for video | `.webp` or `.jpg` | 1920 x 1080 px |
| `gallery[].src` | Supporting screenshots | `.webp` or `.png` | 1600 x 1000 px |

## Naming convention

- `cover.webp`
- `showcase.mp4` (or `.webm` / `.gif` / `.webp`)
- `showcase-poster.webp`
- `gallery-01.webp`, `gallery-02.webp`, ...

## Notes

- Keep `alt` text meaningful in the JSON entry; it is required for accessibility.
- External URLs are allowed for `showcaseMedia.src` (for example a hosted video).
- Do not commit large unoptimised files; prefer compressed WebP and H.264/WebM video.
- The prohibited brand string "Mixxy Studio" must never appear in any asset name or alt text.
