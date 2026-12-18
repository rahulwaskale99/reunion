<p align="center"><a href="https://github.com/rahulwaskale99"><img src="https://raw.githubusercontent.com/rahulwaskale99/rahulwaskale99/main/gallery/signature.svg" width="145" alt="waskel_ji"></a><br><sub>reunion &nbsp; · &nbsp; <a href="https://rahulwaskale99.github.io/stressframe/?guide=reunion">Quick start &amp; optional AI help</a></sub></p>

<div align="center">
  <img src="./public/mark.svg" alt="" width="58">
  <h1>Reunion</h1>
  <p><strong>Years apart. Together again.</strong></p>
  <p>Recreate an old photo with friends anywhere. Slide between years and keep the reveal as a short film.</p>
  <p><a href="https://rahulwaskale99.github.io/reunion/"><strong>Open Reunion ↗</strong></a> &nbsp; · &nbsp; Made by <a href="https://github.com/rahulwaskale99"><strong>waskel_ji</strong></a></p>
  <a href="https://rahulwaskale99.github.io/reunion/"><img width="940" src="./showcase/reunion.gif" alt="Dragging a line across a beach photo changes four childhood friends into adults twenty years later"></a>
</div>

## Try it in a minute

Open [the studio](https://rahulwaskale99.github.io/reunion/), drag across the beach photo, then pick a story from **Memory reel**. Choose **Play demo** to watch the transition or download your own copy. The [four fictional examples](./showcase/photography.md) are included so you can try everything without sharing personal pictures.

1. **Find the old shot.** Upload it, set a title and edit both years.
2. **Line everyone up.** Use **One photo** for a recent picture of the whole group. Try **Camera** to match the original with a translucent overlay and live pose feedback.
3. **Reunite from different places.** In **With friends**, move the numbered pins, then choose **Invite friend** for each spot. Keep the window open while they join. Review their contribution before using it.
4. **Make the reveal.** Adjust framing, then choose **Reveal memory**. Save a JPEG or record a silent 1080 × 1920 reel in MP4 or WebM, depending on browser support. Keep the tab visible during recording.

Save two or more finished pictures under **My memories** to export a timeline ordered by the original year. For a two-generation portrait, try lining up a childhood picture of a parent with a picture of their child at the same age.

## Inside the studio

[![Friends editor with four people detected locally and editable numbered positions](./showcase/friends.jpg)](https://rahulwaskale99.github.io/reunion/)

Each person gets a vertical strip between adjacent pins. This works best for one row of people with similar lighting. The app combines the photos you supply. It doesn't generate older faces or synthesize missing people. Face detection can miss people, especially in small or crowded photos. Add or remove pins manually when needed.

<details>
<summary>See the full desktop and mobile screenshots</summary>
<br>
<img width="72%" align="top" src="./showcase/studio.jpg" alt="Reunion studio on desktop">
<img width="24%" align="top" src="./showcase/phone.jpg" alt="Reunion on a phone-sized viewport">
</details>

## Privacy and connections

- Photos are decoded and re-encoded on the device. Face and pose models load from the site only when needed. There is no photo storage service, sign-in or analytics script.
- **Save memory** stores a draft or finished project in this browser's IndexedDB. Anyone with access to this browser profile can open it. Clearing site data removes the album. Export a copy to keep it.
- Invitations are optional. PeerJS Cloud handles signaling and WebRTC transports the encrypted photos. The room ID and a random 256-bit key travel in the URL fragment. Treat the entire link like a password. Share it privately. Both tabs must stay open, and network addresses can be visible to peers. A crop may still show someone next to you, so review it first.
- If a network blocks peer connections, download the reference, send it privately and add the reply with **Add photo**. A camera needs HTTPS or localhost and browser permission. You can always upload a file instead.
- Camera scores are a rough measure of how closely visible landmarks line up in the frame. They do not identify anyone.

## Run locally

Use Node.js 22.12+ or 24 and npm.

```sh
git clone https://github.com/rahulwaskale99/reunion.git
cd reunion
npm ci
npm run dev
```

To check types, build the static site and run the browser suite with installed Chrome, run

```sh
npm run build
npm test
```

Playwright starts a local preview. Tests cover mobile layout, the slider, file import, local storage, synthetic camera capture, face detection, composition and real video export. Set `PEER_TEST=1` to include the opt-in two-browser transfer test with the public signaling service. Set `REUNION_URL` to test a deployed build. The Pages workflow publishes `dist/` on pushes to `main`.

## Code map

| File | Responsibility |
| --- | --- |
| [Editor](./src/Editor.tsx) and [memory](./src/memory.ts) | Drafts, numbered positions, cropping and composition |
| [Camera](./src/Camera.tsx) and [vision](./src/vision.ts) | Local pose comparison, face detection and camera cleanup |
| [Invite](./src/Invite.tsx) and [link](./src/link.ts) | Invite lifecycle, WebRTC transport and AES-GCM envelopes |
| [Compare](./src/Compare.tsx) and [export](./src/export.ts) | Keyboard and touch comparison, postcards and video recording |
| [Tests](./tests/studio.spec.ts) | Browser scenarios using fictional sample photos |

## Credits

Built by [waskel_ji](https://github.com/rahulwaskale99). Original application code is [MIT licensed](./LICENSE). The bundled [MediaPipe face detector](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite) and [pose landmarker](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task) are from Google. [Third-party notices](./public/licenses/) cover the runtime libraries, fonts and models. [Demo photo provenance](./showcase/photography.md) includes the generation prompts.
