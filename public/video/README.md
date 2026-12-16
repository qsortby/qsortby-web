# Intro video

The home-page intro video is on **YouTube**, not in this folder:
https://www.youtube.com/watch?v=9XvEiozgzcY (1:58, 2026-11-08 cut — source in `design/video/`)

- The video ID lives in `src/consts.ts` → `INTRO_VIDEO_ID`.
- `src/components/IntroVideo.astro` shows a poster with a play button and only
  loads the YouTube player (from youtube-nocookie.com) when someone presses play.
- Poster: `qsortby-intro-poster.jpg`, rendered from `design/video-poster.html`
  (1600×900, JPEG q85). It shows Saltmoor, the demo store, with real product
  photos. Open that file from `design/` in a browser and screenshot it at
  1600×900 to re-render.
- `qsortby-intro-youtube.jpg` is the previous poster (the video's YouTube
  thumbnail) and is no longer used by any page.

`qsortby-intro.mp4` / `qsortby-intro.jpg` are the old self-hosted cut (1:37)
and are no longer used by any page.
