## ADDED Requirements

### Requirement: Local and home network access

The capture CLI SHALL bind to loopback by default and accept an explicit LAN option that also permits listeners on the home network. The capture service SHALL serve the overlay, studio and WebSocket feed on its bound port.

#### Scenario: Default startup

- **WHEN** capture starts with default network options
- **THEN** local listeners can connect and another computer cannot reach the listener via the Mac's LAN address

#### Scenario: Two-machine setup

- **WHEN** LAN mode is enabled and a second computer connects using a reachable LAN address
- **THEN** it receives the same snapshot and stream as a local listener

### Requirement: Copyable startup URLs

After capture and binding succeed, the CLI SHALL print labeled WebSocket and OBS Browser Source URLs for each available mode using the actual listening port. Each LAN OBS URL SHALL use its advertised interface address for both the static page and the WebSocket endpoint by default. The page SHALL use the actual bound port, including when the OS assigns it. Additional browser origins MAY be allowed for independently hosted overlays. Output SHALL identify the assumed static-page address.

#### Scenario: Local-only startup

- **WHEN** the server starts on loopback
- **THEN** it prints both one-machine URLs and a runnable command for enabling LAN mode

#### Scenario: LAN startup with multiple interfaces

- **WHEN** the server starts in LAN mode with two candidate non-loopback IPv4 addresses
- **THEN** it prints the one-machine pair plus a pair per candidate labeled by interface, with each LAN OBS URL embedding the matching Mac address and bound port

#### Scenario: Unavailable address

- **WHEN** binding fails or no eligible LAN address exists
- **THEN** it reports the condition and omits URLs for any unavailable mode
