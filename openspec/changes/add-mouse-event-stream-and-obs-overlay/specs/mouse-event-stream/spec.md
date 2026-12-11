## ADDED Requirements

### Requirement: Desktop mouse capture

The server SHALL passively broadcast movement (including drags), button-down, button-up, click and scroll events from the logged-in macOS desktop as versioned JSON WebSocket text frames. Each event SHALL carry its own desktop coordinates. Button events SHALL identify the button and scroll events SHALL report signed horizontal and vertical deltas. The feed SHALL contain only mouse and stream metadata.

#### Scenario: Another application has focus

- **WHEN** two listeners are connected and the user moves, clicks and scrolls over another app
- **THEN** both receive the corresponding events with coordinates, and the foreground app continues to receive the input

#### Scenario: Fast movement around a press

- **WHEN** successive moves are coalesced and the user presses and releases between movement updates
- **THEN** listeners receive both transitions in order at their captured positions, and older buffered motion is never delivered after the transitions

### Requirement: Display selection and initial position

The CLI SHALL list displays, accept a selected display and default to the main display. The server SHALL send a snapshot as each listener's first frame with the current position and the selected display's identifier, origin and dimensions in the same global coordinate space. It SHALL refresh the snapshot when the selected display's bounds change.

#### Scenario: Connection before any movement

- **WHEN** a listener connects or reconnects while the cursor is stationary
- **THEN** it receives the actual cursor position and selected display bounds without waiting for movement

#### Scenario: Secondary display left of the main display

- **WHEN** the selected display has a negative horizontal origin
- **THEN** the snapshot includes that origin and subsequent event coordinates use the same reference even outside the selected display

### Requirement: Capture startup failure

The CLI SHALL report a failed permission check or unavailable display with actionable guidance before advertising readiness.

#### Scenario: Permission denied

- **WHEN** macOS denies the capture backend access
- **THEN** startup reports the permission needed for the launcher and exits unsuccessfully without printing ready URLs
