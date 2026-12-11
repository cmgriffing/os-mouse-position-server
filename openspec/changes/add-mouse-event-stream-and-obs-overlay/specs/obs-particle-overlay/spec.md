## ADDED Requirements

### Requirement: Standalone static OBS client

The overlay SHALL run from static files served by the capture CLI or an independent static host. It SHALL use the WebSocket URL supplied by the page's `ws` query parameter and use the page host, port and corresponding WebSocket scheme when omitted.

#### Scenario: OBS on a second computer

- **WHEN** OBS loads the page from the capture Mac with the Mac's LAN WebSocket endpoint in the query
- **THEN** the page obtains its assets over HTTP from the Mac and receives mouse events directly from the Mac

### Requirement: Transparent display-aligned effects

The overlay SHALL draw a fading movement trail and one burst per button-down on a transparent background. It SHALL map events relative to the selected display into the Browser Source viewport and suppress new particles for out-of-bounds events.

#### Scenario: Scaled capture

- **WHEN** the display and overlay have matching OBS transforms and a user presses at the center or near a corner
- **THEN** one burst appears under the captured pointer even when the viewport resolution differs from the display resolution

#### Scenario: Pointer leaves and returns

- **WHEN** the pointer moves off the selected display and re-enters at another edge
- **THEN** old particles fade, no off-display burst appears and the trail restarts without drawing a line across the display

### Requirement: Transparent idle and reconnect behavior

The page SHALL become fully transparent when particles expire and SHALL automatically reconnect after a capture interruption. It SHALL reset movement history and use the new snapshot before rendering new events.

#### Scenario: Capture restarts while OBS is live

- **WHEN** the server disconnects and later becomes available at the same URL
- **THEN** particles fade to transparency, rendering resumes from fresh state without an OBS refresh, and no stale trail connects the two sessions
