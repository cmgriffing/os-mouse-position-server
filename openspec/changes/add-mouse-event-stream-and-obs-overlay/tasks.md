## 1. Verify capture on macOS

- [ ] 1.1 Compare the startup cursor query, selected display bounds and native move, drag, button and wheel events on a scaled Mac display. Record the backend and permissions that satisfy the stream contract.
- [ ] 1.2 Implement display listing and selection, main-display default, snapshot reads and bounds-change notifications. Exercise an offset secondary display.
- [x] 1.3 Verify startup with permission denied and with an unavailable display. Report actionable errors and exit before advertising endpoints.

## 2. Deliver the WebSocket capture CLI

- [x] 2.1 Add the Node.js/TypeScript CLI and connect the macOS backend to a read-only WebSocket server. Deliver a fresh snapshot first to each listener.
- [x] 2.2 Normalize the version 1 mouse frames, coalesce moves, preserve discrete event order and bound per-listener buffering. Verify with two simultaneous listeners and a slow consumer.
- [x] 2.3 Implement loopback and opt-in LAN binding, origin handling and copyable startup URLs. Check the actual bound port, multiple interfaces, missing LAN addresses and bind failures.

## 3. Deliver the independent static overlay

- [x] 3.1 Package the page and assets as a standalone directory. Connect using the query endpoint or loopback default, and reconnect with fresh state after interruption.
- [x] 3.2 Map desktop coordinates to the selected display and draw a fading trail and one burst per press. Verify transparency, out-of-bounds handling and trail resets on exit and re-entry.

## 4. Verify both OBS setups

- [x] 4.1 Document the CLI, mouse event contract, required permissions, independent static hosting command and OBS sizing instructions.
- [ ] 4.2 On one Mac, paste the printed Browser Source URL into OBS and check center and corner alignment during whole-display capture, including on a scaled display.
- [ ] 4.3 Serve the downloaded static directory on a second machine, paste the printed LAN Browser Source URL into OBS and verify the trail and bursts. Restart capture and confirm recovery without refreshing OBS.

### Verification notes

- Quartz listed one active main display, ID 2, with logical bounds of 3840 × 2160 at (0, 0). Requesting an unavailable ID exited with status 1 and printed display-selection guidance. Starting capture on the available display also exited with status 1 and printed Input Monitoring guidance. Neither failure advertised endpoints.
- The implementation uses a mouse-only, listen-only Quartz event tap. Local, unposted Quartz events exercised fractional negative coordinates, dragged movement, button transitions, clicks, and signed two-axis wheel deltas. Live comparison on a scaled Mac requires a launcher with Input Monitoring permission.
- The offset-display and OBS checks remain open for a physical secondary display and a second OBS host. The README includes the alignment and restart procedure.
- A headless Chromium Browser Source equivalent used separate loopback HTTP and WebSocket servers, a 2× backing scale, and fixture frames for a negative-origin display. Canvas pixel checks verified a centered burst, fading to zero alpha, suppression on exit, a fresh trail after re-entry, and reconnect gating on a new snapshot.
- All seven automated tests passed, including the built CLI with a fixture helper, two simultaneous WebSocket listeners, isolation of a paused TCP reader, origin restrictions, port conflicts, LAN link selection, and rapid exit/re-entry.
