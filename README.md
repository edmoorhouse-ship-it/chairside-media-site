# Chairside Media site (Cloudflare Pages)

This folder is the whole site at https://chairside-media-preview.pages.dev.
A Cloudflare direct upload replaces the whole site, so always upload the full folder.

## Where the sample videos go

- Put each video in `start/samples/` named `<code>.mp4` (for example `start/samples/green-xg8rt.mp4`).
- The code must match one of the codes in the `SAMPLES` list in `start/tap.html`.
- Each practice's link is `https://chairside-media-preview.pages.dev/start/tap?v=<code>`.
- Keep each file under 25 MB (the Cloudflare Pages limit). Use H.264 MP4 with the moov atom at the front (`-movflags +faststart`).
- If a code has no video yet, the page shows "This video isn't up yet" and a Text Evan button.

## Rules for the videos

- No patient on camera.
- No AI-made or AI-animated likeness of any doctor.
- No promises of views, leads or patients.
- Nothing gets posted publicly. These are private samples for one practice each.
