# Encrypted backup

**Settings → Privacy → Encrypted backup** saves everything on the device in one encrypted `.bridgebackup` file. People keep it wherever they like (iCloud Drive, Google Drive, a USB drive) and open it on any device. BridgeAAC runs no server for this and makes no network request.

Code: [`src/io/secureBackup.ts`](../src/io/secureBackup.ts) (file format), [`src/store/fullBackup.ts`](../src/store/fullBackup.ts) (contents, merging), [`src/ui/BackupSection.tsx`](../src/ui/BackupSection.tsx) and [`src/ui/RestoreModal.tsx`](../src/ui/RestoreModal.tsx).

## Recovery code

25 characters in five groups: 24 random Crockford base32 characters (120 bits) and one check character that catches any single wrong character. Case, spaces and dashes don't matter; `O` reads as `0`, `I` and `L` as `1`. The app generates it, so it can't be a weak password. It stays on the device so later backups take one tap, and it can be shown again in Settings. A device that restores a backup adopts its code if it has none. A lost code can't be recovered by anyone.

## File format (version 1)

| Part | Content |
|---|---|
| 17 bytes | `BRIDGEAAC-BACKUP\n` |
| 4 bytes | header length, big-endian, at most 4096 |
| header | JSON: `v`, `alg`, `kdf`, `iter`, `salt`, `iv` |
| rest | AES-256-GCM ciphertext and tag of a zip file |

The key is PBKDF2-SHA256 of the recovery code with a new 16-byte salt and 310,000 iterations. Everything before the ciphertext is authenticated, so no byte of the file can change unnoticed. Readers refuse fewer than 100,000 or more than 2,000,000 iterations. File size and save date stay visible to whoever stores the file.

## What's inside

Boards, pictures, recordings, saved phrases, history, learned words, planner, stars, moods, custom soundboard, About me, caregiver notes (still locked by their own passcode if one is set) and settings.

Left out: the PIN, the recovery code, district boards and credentials, downloaded voices, and cached ARASAAC pictures and speech, which download again.

Each backup is decrypted and read back before it's handed to the person.

## Restoring

The whole file is decrypted and checked before anything is written.

- **Add to this device** never deletes. Each board carries the versions it grew from. A backup that descends from the local board updates it; one the local board already includes is skipped; if both changed, both are kept and the second is named "(from backup)". Phrases and lists are combined. Locked caregiver notes, the PIN and settings are left alone.
- **Replace everything** makes the device match the backup. New data is written first, so running out of space deletes nothing. The PIN, district boards and the district enrollment stay. Online features are never turned on.

Adding doesn't carry deletions: a board deleted on one device comes back if a backup containing it is added.
