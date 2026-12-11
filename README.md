# OS Mouse Position Server

Turn desktop mouse movement into a transparent overlay for OBS. Lead a tabby with a laser pointer, lay roller coaster track as you move, or launch fireworks on a click. Trail studio lets you try the effects in a browser and copy a Browser Source URL with your settings.

**Live desktop capture runs on macOS.** Trail studio, the OBS overlay, and other WebSocket listeners can run on macOS, Windows, or Linux. You can design and preview an effect with just a browser and Node.js.

![Trail studio’s eight illustrated presets, including a ginger tabby chasing a laser, a roller coaster, and a school of koi.](docs/images/trail-presets.png)

## Try an overlay

For live capture and OBS, skip to [Start capture on the Mac](#1-start-capture-on-the-mac). The capture command also serves the studio and overlay.

For a preview on any supported OS, install Node.js 22 or later and run `npm run studio` from the repository root. With the standalone ZIP, extract it and run `node serve.mjs` in the extracted folder. Open the **Trail studio preview** link it prints. Choose a preset, then move, click, or hold the pointer still inside **Preview**. This preview uses your browser pointer.

| Preset | Move | Click |
| --- | --- | --- |
| Laser cat | Lead a tabby that pounces past the laser. Hold still to watch it groom and fall asleep. | Drop a fish-shaped treat that distracts the cat. |
| Roller coaster | Lay track and draw loops. Cars follow at a steady pace and fall off the open end. Shorter fades make them faster. | Twist the next stretch of track into a corkscrew. |
| Fireworks | Draw with a sparkler that sheds falling embers. | Cycle through a chrysanthemum, a gold willow, and crossed rings. |
| Koi pond | Guide patterned koi with beating fins and swaying tails. | Send ripples across the pond. |
| Wildflower | Grow a flowering vine along the pointer path. | Open a flower and release pollen. |
| Blockfall | Drop beveled puzzle pieces that spark on landing. | Scatter a handful of blocks. |
| Comet | Guide a faceted meteor with a trail of embers. | Scatter glowing fragments. |
| Classic | Draw a fine filament with traveling highlights. | Flash a calibration ring. |

## Use a preset in OBS

### 1. Start capture on the Mac

Install Node.js 22 or later and the Xcode Command Line Tools (`xcode-select --install`). In a terminal, run these commands from the repository root.

```sh
npm ci
npm run build
npm start
```

Capture uses the main display by default. To choose another, run `npm start -- --list-displays` and then `npm start -- --display ID` with an ID from the list. Use Control-C to stop a running capture before restarting it.

On first run, macOS may ask for **Input Monitoring**. In **System Settings → Privacy & Security → Input Monitoring**, enable the app macOS identifies for this run, such as Terminal or Kepler. If necessary, add it with **+**. Quit and reopen that app, then start capture again. [Apple’s Input Monitoring guide](https://support.apple.com/en-bn/guide/mac-help/mchl4cedafb6/mac)

### 2. Copy the configured URL

When capture starts, it prints a **Local Trail studio** link. Open it on the capture Mac, choose a preset, adjust its color, scale, fade, and press effect, then select **Copy Browser Source URL**. Each URL stores its own settings, so different scenes can use different presets.

### 3. Align the overlay

Add a whole-display capture source in OBS. Add a **Browser Source** above it, leave **Local file** unchecked, and paste the copied URL. Set the Browser Source width and height to the captured display’s uncropped pixel dimensions. Match the two sources’ scale, position, alignment, and crop in **Transform → Edit Transform**.

Enable the display source’s cursor for an alignment check. Move to each corner and press once. The effect should follow the pointer across the whole display, including on Retina screens.

### Using a separate OBS machine

Run one command on the capture Mac after building the project.

```sh
npm start -- --lan
```

Open the printed **LAN (…) Trail studio** link on the OBS machine and copy the configured Browser Source URL. Both the page and the mouse feed come from the Mac on the same port. For example, a Mac at `192.168.1.23` serves Trail studio at `http://192.168.1.23:8765/config.html`, the transparent overlay at `http://192.168.1.23:8765/`, and mouse events at `ws://192.168.1.23:8765`. Use `--port 8766` if you prefer port 8766 for all three.

Use LAN mode on a trusted network. Reachable native clients can subscribe to mouse events. If OBS cannot connect, choose the printed interface reachable from OBS and check that the selected TCP port is allowed through the Mac firewall.

## Make your own mouse chaser

Open the repository in a coding agent, or give it the extracted overlay folder if you are working from the standalone ZIP. In Trail studio, select **make your own mouse chaser**. Replace the bracketed parts of the editable template, choose **Copy prompt**, and paste it into the agent. [Open the prompt template on the capture Mac](http://127.0.0.1:8765/config.html#create-overlay)

Describe behavior a viewer can recognize. “A paper airplane glides past the dot on sharp turns, circles twice when I stop, and lands on a target when I click” gives the agent a movement rule, an idle animation, and a press interaction it can test.

For a repeating mark along a stroke, start from an illustrated preset such as Wildflower. For a character that moves after the pointer stops, start from Laser cat. Both use the shared renderer and mapped display coordinates. A new preset needs a picker entry, thumbnail, and preview hint, and its settings should survive a Browser Source URL round trip.

Edit the overlay on the machine that serves it, refresh the studio, and select the new preset. Try a quick turn, a pause, a single press, and leaving and re-entering the preview. Disable click effects and try another press. Once the movement feels right, copy the source URL into OBS. Refresh the OBS Browser Source to load your updated files.

## Ports and troubleshooting

| Setting | Default | What it controls |
| --- | --- | --- |
| Capture and overlay | `127.0.0.1:8765` | One listener serves HTTP pages and WebSocket events. Use `--lan` for other machines or `--port 0` to choose an available port. |
| Standalone studio preview | `127.0.0.1:3000` | Optional local preview via `npm run studio`. |
| Additional browser origin | `--origin HTTP_ORIGIN` | Allow a separately hosted overlay to subscribe. Repeat for additional origins and set **Capture WebSocket** in that studio to the printed WebSocket address. |

**The browser shows “Cannot GET /” or a directory listing.** Open the HTTP link printed by the current capture CLI. If the port is in use, restart with `npm start -- --port 8766` (add `--lan` for another machine) and copy the new link. If you updated an earlier installation, run `npm run build` first.

**The effect is offset or appears on the wrong display.** Check the selected display ID and the two OBS source transforms. If you disconnected a monitor, list displays again and restart capture with an active ID.

## Listen to the WebSocket directly

While capture is running, inspect the stream with Node.js 22 or later.

```sh
node --input-type=module -e "const ws = new WebSocket('ws://127.0.0.1:8765'); ws.onmessage = e => console.log(e.data)"
```

Each text frame contains one JSON object with `v: 1`, a `type`, and the pointer’s global logical coordinates `x` and `y`. A fresh connection starts with a snapshot of the selected display.

```json
{"v":1,"type":"snapshot","x":-400,"y":180,"display":{"id":"2","x":-1440,"y":0,"width":1440,"height":900}}
```

| Event | Payload and behavior |
| --- | --- |
| `snapshot` | Includes display ID, origin, width, and height. Also sent when the selected display bounds change. |
| `move` | Includes dragging. Consecutive moves are coalesced to roughly 60 frames per second. |
| `down`, `up` | Includes `button` as `primary`, `secondary`, `middle`, or `button-N` for an extra Quartz button. The overlay triggers its press effect on `down`. |
| `click` | Follows a matching press and release without an intervening drag of that button. A double-click produces two click sequences. |
| `scroll` | Includes signed `deltaX` and `deltaY` in Quartz scroll points. |

Coordinates increase rightward and downward. A monitor left of the main display can have a negative origin, and events may fall outside the selected display. Subtract the display origin before scaling each axis to the overlay.

```js
const viewportX = (event.x - display.x) / display.width * viewportWidth
const viewportY = (event.y - display.y) / display.height * viewportHeight
```

With the sample snapshot, a 1920 × 1080 viewport places the pointer at approximately (1387, 216). Pending motion is flushed before button transitions. The stream is read-only. Sending application data closes the connection, as does exceeding the 64 KiB outgoing buffer limit for a slow listener. Reconnect to receive a fresh snapshot.

## Development

Run `npm ci` and `npm test` from the repository root to build and run the tests. On macOS the build compiles the native Quartz capture helper. Overlay edits are served directly from the overlay directory and take effect when you refresh the studio or Browser Source.

Released under the [MIT License](LICENSE).
