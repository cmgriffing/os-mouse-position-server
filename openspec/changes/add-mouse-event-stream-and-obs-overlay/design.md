## Context

The repository contains a README and license. The first operator captures a whole macOS display. OBS can run on that Mac or another computer on the home LAN.

## Goals / Non-Goals

Deliver a mouse feed usable by general listeners and a static OBS demo that can be downloaded and served independently. Windows and Linux capture are follow-up work. Linux feasibility should be assessed separately for X11 and native Wayland. Window capture, remote pointer control and Internet hosting fall outside this release.

## Decisions

**Capture on the Mac.** Use Node.js/TypeScript and `ws` for the CLI. Isolate native code behind operations to list displays, read the current position and observe events. Evaluate `uiohook-napi` against actual macOS permissions, drag movement and Retina coordinates. Its documented API provides mouse events. Use Quartz for display bounds and the initial cursor query. If the hook cannot report coordinates consistently with these queries, use a small listen-only Quartz helper for observation as well. A polling-only approach can miss short presses. [Hook API](https://github.com/SnosMe/uiohook-napi#api) · [Quartz display services](https://developer.apple.com/documentation/coregraphics/quartz-display-services)

**Send one JSON object per WebSocket text frame.** Start every connection with a fresh snapshot. The proposed version 1 shapes include:

```json
{"v":1,"type":"snapshot","x":-400,"y":180,"display":{"id":"2","x":-1440,"y":0,"width":1440,"height":900}}
{"v":1,"type":"move","x":-395,"y":182}
{"v":1,"type":"down","button":"primary","x":-395,"y":182}
{"v":1,"type":"up","button":"primary","x":-395,"y":182}
{"v":1,"type":"click","button":"primary","x":-395,"y":182}
{"v":1,"type":"scroll","deltaX":0,"deltaY":1,"x":-395,"y":182}
```

Coordinates use the desktop's global logical coordinate space with positive y down. Include the selected display's offset even when the cursor is outside it. Default to the main display and allow selection from a CLI listing. Refresh the snapshot when its bounds change. Group successive moves to about 60 updates per second, flushing or discarding older pending motion before a discrete event. Preserve discrete event order and isolate slow listeners with bounded buffering and disconnect on overflow.

**Print links the operator can paste.** Use one HTTP listener for static overlay assets and WebSocket upgrades, defaulting to port 8765. Generate local and opt-in LAN links using the bound port. Allow the advertised origins and explicitly configured additional browser origins. LAN mode is intended for a trusted home network where other reachable native clients can subscribe.

**Render independently in OBS.** Ship HTML, JavaScript and any assets together. The capture CLI serves these assets directly. For a standalone preview, the operator can run `node serve.mjs` in the overlay folder. Render a transparent canvas above Display Capture with matching aspect ratio, position, crop and scale. Map each axis independently, e.g. `canvasX = (event.x - display.x) / display.width * viewportWidth`. Use the canvas backing scale only during rendering. Track the last in-bounds point, clear that history on exit or disconnect, and let existing particles expire. Use down events for bursts so a subsequent click cannot draw a second burst.

## Risks / Trade-offs

- macOS permission prompts vary with the launch method. Detect startup failure before printing ready links and test guidance with the actual CLI launcher. [Apple Input Monitoring settings](https://support.apple.com/guide/mac-help/mchl4cedafb6/mac)
- A non-loopback interface can belong to a VPN. Label candidate addresses by interface and verify reachability from the OBS host during the LAN demo.
- OBS can scale a Retina display differently from the canvas. Check the center and all four corners on a scaled display and on a display with an offset origin.

## Open Questions

The macOS spike must establish which native backend provides a consistent initial position, event position and display bounds, and which permissions that backend needs. The public stream contract is the acceptance criterion for that choice.
