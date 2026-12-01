# Lumen Drift — an original arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ahhamuse/lumen-drift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ahhamuse/lumen-drift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pilot a light-skiff through the void, harvest lumen orbs, and dodge the
creatures that hunt the light. A complete, original arcade game that plays
offline in a desktop browser from its own static files — no libraries, no
network requests, all art drawn in code and all sound synthesized live with
WebAudio.

## How to play

- **WASD / arrows** — fly
- **Mouse** — aim · **Click / Space (hold)** — fire
- **Shift / right-click** — dash (brief invulnerability, 0.9s cooldown)
- **P** — pause · **M** — mute · **Enter / R** — start again, instantly

Gold lumen orbs chain your combo up to x5 — every kill and every orb feeds
it, and it fades after 3 seconds without one. Kills at close range pay +50%,
and dashing through a creature scores a near miss. Three void creatures hunt
you: **shards** drift straight at you, **darts** flash a telegraph and then
lunge, **spitters** keep their distance and shoot void orbs back. Every
fifth wave is a swarm. Pick up **shield** cells (block one hit) and
**overcharge** (double fire rate for 6 seconds). Three hull hearts; the game
over screen always names what killed you.

## Run it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
```

or `node serve.ts` from the repository root (serves on http://localhost:8080).
No build step, no network requests — everything the game loads is a file
under `game/`.

---

## License

MIT. See `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bq6d6bxm&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
