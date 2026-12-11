## Why

An OBS operator wants viewers to see where the presenter moves and clicks on a shared Mac display. Rendering the effects on the OBS machine lets the presenter use the same mouse feed for local recording or a two-machine home studio.

## What Changes

- Add a macOS capture CLI that streams desktop mouse coordinates, button events and scrolling to WebSocket listeners. Include the current position and selected display bounds when a listener connects.
- Support loopback by default and opt-in home LAN access. Print copyable WebSocket and OBS Browser Source URLs for the available connection modes.
- Ship a downloadable static overlay that the operator serves on the OBS machine. It renders a fading trail and press bursts over one whole-display capture.
- Keep the event format independent of the macOS capture backend so future Windows and Linux backends can serve the same listeners.

## Capabilities

### New Capabilities

- `mouse-event-stream` covers macOS capture, display selection and the WebSocket event contract.
- `capture-server-access` covers network binding and startup connection instructions.
- `obs-particle-overlay` covers the standalone static client, display mapping, effects and reconnection.

### Modified Capabilities

## Impact

This introduces a Node.js/TypeScript CLI with a native macOS input dependency, a public read-only WebSocket protocol and a separately distributable static page. Capture requires access to the logged-in Mac desktop. Operators running OBS on another machine enable LAN access on the Mac and load the overlay directly from its capture port.
