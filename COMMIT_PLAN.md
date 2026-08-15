# Commit Plan — Voice / Room Bug Fixes

Six commits, ordered so each one is independently reviewable. Run them in order from the repo root (`C:\Users\Dulhara\Desktop\saranga\liteCordChat`).

Some bugs that touch the same file are bundled into a single commit — that keeps each commit a coherent unit and avoids needing `git add -p` for partial chunks.

---

## Commit 1 — fix(audio): repair silent rejoin and clear stale peer nodes

**Bugs fixed**
- AudioContext stuck `suspended` after auto-rejoin (or any path where the click handler fires before the first remote track arrives). `resume()` returned early when `audioCtx` was null, so the user gesture was wasted and the lazily-created context later had no recent gesture to consume.
- `setupPeer` re-init path nulled the `audioCtx` but left every other peer's `MediaStreamAudioSourceNode`s pointing at the dead context — those peers stayed silent forever.

**What changed**
- `resume()` now lazily calls `init()` if `audioCtx` is missing, so the gesture-driven click/touch handler creates the context AND resumes it in the same gesture.
- The closed-context recovery branch in `setupPeer` now calls `removeAllPeers()` before re-initing so dead node refs are cleared.

**Stage**
```
git add client/src/features/voice/utils/audio-engine.ts
```

**Commit message**
```
fix(audio): repair silent rejoin and clear stale peer nodes on re-init

resume() now lazily initialises the AudioContext so a click/touch handler
fired before the first remote track creates AND resumes the context inside
the same user gesture. Previously the gesture was wasted and the context
created later (inside setupPeer) had no recent activation, leaving it
suspended forever.

The closed-context recovery branch in setupPeer also clears all peer nodes
before re-initing — otherwise nodes from other peers reference the dead
context and stay silent with no way to recover.
```

---

## Commit 2 — fix(webrtc): TURN config, ICE-restart, candidate buffering, naming cleanup

**Bugs fixed**
- No TURN server, so peers behind symmetric NATs (mobile carriers, corporate firewalls, double-NAT home routers) silently failed to connect.
- ICE candidates received before `setRemoteDescription` were dropped because `addIceCandidate` rejects with no remote description set.
- `pc.connectionState === 'failed'` and `pc.iceConnectionState === 'failed'` were only logged — no `restartIce()`, so a transient network glitch killed the connection permanently.
- `isPolite` parameter was misnamed (caller passed `isImpolite`) and the dead `!targetMap.current.has(from)` check inside `processSignal` was unreachable.

**What changed**
- New `ICE_SERVERS` export in `client/src/config.ts` driven by `VITE_TURN_URL` / `VITE_TURN_USERNAME` / `VITE_TURN_CREDENTIAL` env vars, with a clear console warning when no TURN is configured.
- `useWebRTC` now imports `ICE_SERVERS` instead of hardcoding STUN.
- ICE candidates received before remote description set are buffered in a per-peer queue (`pendingCandidates` ref) and replayed via `flushPendingCandidates` after `setRemoteDescription`. Cleanup runs when a peer leaves.
- `onconnectionstatechange` and `oniceconnectionstatechange` now call `pc.restartIce()` on `'failed'`.
- Parameter renamed `isPolite` → `isImpolite` to match the caller's semantics; log message and dead-code check removed.

**Configure TURN (recommended)** — add to `client/.env`:
```
VITE_TURN_URL=turn:your-turn-host:3478,turns:your-turn-host:5349
VITE_TURN_USERNAME=your-username
VITE_TURN_CREDENTIAL=your-password
```

**Stage**
```
git add client/src/config.ts client/src/features/voice/hooks/useWebRTC.ts
```

**Commit message**
```
fix(webrtc): TURN config, ICE restart, ICE-candidate buffering

- ICE_SERVERS is now built from VITE_TURN_URL/USERNAME/CREDENTIAL env vars
  with a console.info nudge when no TURN is configured. STUN-only cannot
  traverse symmetric NATs, which is the most likely cause of "I see them
  but hear nothing" on cross-network calls.
- ICE candidates that arrive before setRemoteDescription are now buffered
  per-peer and replayed afterwards. Previously addIceCandidate would throw
  and the candidate was silently lost, sometimes preventing connection.
- 'failed' state on connection or ICE state now triggers pc.restartIce()
  instead of just logging — recovers from transient network glitches.
- Renamed misleading isPolite → isImpolite and dropped a dead code path
  in processSignal.
```

---

## Commit 3 — fix(home): block room entry when microphone is denied

**Bug fixed**
- `Home.handleCreateRoom` / `handleJoinRoom` called `setLocalStream(stream)` unconditionally even when `startStream()` returned `null` (mic denied). The user proceeded into the room with no mic, sent silence, and the UI gave no warning.

**What changed**
- Both handlers now early-return with a clear error message when the stream is null.

**Stage**
```
git add client/src/features/gatekeeper/components/Home.tsx
```

**Commit message**
```
fix(home): block room entry when microphone permission is denied

startStream() returns null when the user denies mic access. The previous
code called setLocalStream(null) and proceeded to the room anyway, leaving
the user unable to be heard with no UI hint as to why.
```

---

## Commit 4 — fix(room): exit rejoin loop when server errors out

**Bug fixed**
- If saved-credential rejoin failed (room burned, expired token, server down), `room` stayed null and `isRejoiningRef.current` stayed `true` forever, so the redirect-home effect never fired. User was stuck on "REJOINING MESH..." indefinitely.

**What changed**
- Rejoin effect now installs a 10-second hard timeout that bails to `/`.
- Mic-denial during rejoin now also bails to `/` instead of trying to join with no stream.
- New effect listens for `lastError` while rejoining and bails to `/` (server returns ERROR for room-not-found / bad token).
- All bail paths clear `sessionStore` so the user isn't immediately re-attempted.

**Stage**
```
git add client/src/features/triptych/components/RoomPage.tsx
```

**Commit message**
```
fix(room): exit rejoin loop on server error, mic denial, or timeout

Previously a failed rejoin (burned room, expired token, mic denied,
unreachable server) left the page stuck on "REJOINING MESH..." forever
because isRejoiningRef.current was only cleared when room became truthy.

Now: lastError aborts the rejoin and redirects home, a 10s timeout catches
unresponsive servers, and a null stream from getUserMedia also redirects
instead of joining without audio. All paths clear sessionStorage to avoid
an immediate retry loop.
```

---

## Commit 5 — fix(socket): preserve local stream across transient disconnects

**Bug fixed**
- The socket `'disconnect'` handler stopped every local audio track. After a network blip + auto-reconnect, the user's mic was dead and they had to re-grant permission. Combined with the above bug, transient disconnects were unrecoverable.

**What changed**
- `disconnect` handler no longer touches `localStream`. Stream is now stopped only on deliberate `leaveRoom()` or when replaced via `setLocalStream`.
- `setLocalStream` now stops the previous stream's tracks when replaced — prevents a microphone leak when the store is reused without explicit cleanup.

**Stage**
```
git add client/src/store/useSocketStore.ts
```

**Commit message**
```
fix(socket): preserve local stream across transient disconnects

Stopping the local stream on every socket 'disconnect' event meant a
network blip killed the microphone — the user had to re-grant permission
just to recover from a momentary hiccup. The stream is now stopped only
on deliberate leaveRoom() or when replaced via setLocalStream (which
also tears down the previous stream to avoid a mic leak).
```

---

## Commit 6 — fix(server): reject duplicate joins, force socket leave on burn

**Bugs fixed**
- `roomManager.joinRoom` had no idempotency: a retried JOIN_ROOM (race, flaky network) appended a duplicate member entry to `room.members[]` that then never got cleaned up.
- `BURN_ROOM` emitted `ROOM_BURNED` but didn't `socket.leave(roomId)` for the members. Sockets stayed in the io room namespace; if a new room was later created with the same id, broadcasts leaked to those ghosts.

**What changed**
- `joinRoom` now early-returns the existing room if the socket is already a member.
- `BURN_ROOM` handler now calls `io.in(roomId).socketsLeave(roomId)` so the io registry is cleaned alongside the application state.

**Stage**
```
git add server/src/features/rooms/room-manager.ts server/src/features/signaling/handlers.ts
```

**Commit message**
```
fix(server): idempotent join, force socket leave on burn

joinRoom is now idempotent — a retried JOIN_ROOM from the same socket
returns the current room state instead of appending a duplicate member
entry that no cleanup path would ever reach.

BURN_ROOM now also calls io.in(roomId).socketsLeave(roomId). Without it,
sockets stayed in Socket.io's internal room registry after burn, and a
new room created with the same id would leak broadcasts to ghosts.
```

---

## Suggested workflow

```bash
# from repo root
git add client/src/features/voice/utils/audio-engine.ts
git commit -m "fix(audio): repair silent rejoin and clear stale peer nodes on re-init" # full body from above

git add client/src/config.ts client/src/features/voice/hooks/useWebRTC.ts
git commit -m "fix(webrtc): TURN config, ICE restart, ICE-candidate buffering"

git add client/src/features/gatekeeper/components/Home.tsx
git commit -m "fix(home): block room entry when microphone permission is denied"

git add client/src/features/triptych/components/RoomPage.tsx
git commit -m "fix(room): exit rejoin loop on server error, mic denial, or timeout"

git add client/src/store/useSocketStore.ts
git commit -m "fix(socket): preserve local stream across transient disconnects"

git add server/src/features/rooms/room-manager.ts server/src/features/signaling/handlers.ts
git commit -m "fix(server): idempotent join, force socket leave on burn"
```

Use a HEREDOC (`-m "$(cat <<'EOF' ... EOF)"`) if you want the longer body text from each section in the actual commit message.

---

## Verification

- `cd client && npm run build` — passes (already verified, 144 modules transformed, 222ms).
- Server `tsup` build was failing before these changes due to a `consola` dependency issue unrelated to source code.
- The two-pre-existing TS errors in the server (`@litecordchat/shared` not resolving under raw `tsc`) were already there; the build pipeline (tsup) handles the alias separately.

## Manual smoke test plan

1. Set `VITE_TURN_URL` etc. in `client/.env` (or skip TURN to keep STUN-only and verify same-network calls still work).
2. Two browser tabs → create + join a room. Both should hear each other immediately, even if one tab was opened from a stale URL after a refresh.
3. Deny mic permission on the join flow → should now show the new error message and stay on Home instead of advancing.
4. Force-refresh inside the room → "REJOINING MESH" should either restore the session or redirect home within 10s.
5. Toggle airplane mode briefly → on reconnect, the mic light should still be on (no re-permission prompt).
6. Burn a room as host → all members redirect home, and re-creating a room with the same id starts fresh with no ghost broadcasts.
