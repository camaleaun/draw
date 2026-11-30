# 0006 — The lock is the core's: move and remove

Status: accepted (0.34).

## Context

A block of the core is locked with `lock: { move, remove }`: it can be kept in its place, kept from being removed, or both. The package kept one boolean, `locked`, and read either key of the core's lock as locked, so the two locks could not be told apart and a host could not offer the core's own choices (the lock modal of the block editor).

## Decision

- The model keeps `locked: { move?: true, remove?: true }`, with only what is true; nothing when neither is. `fromCore`/`from_core` read the core's `lock` that way and `toCore`/`to_core` write it back byte for byte (`packages/fixtures/lock.json`, the same cases in PHP and TypeScript).
- A boolean is no lock. Nothing wrote it before 0.71, which is the first version: there is no migration.
- `Clean` keeps only `move` and `remove`, and only when true.

## Consequences

- A host that locks a block says what it locks: its position (`move`) or its removal (`remove`).
