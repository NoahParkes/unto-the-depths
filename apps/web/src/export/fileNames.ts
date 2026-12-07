/**
 * The longest name, in characters, given to an exported file before its extension.
 */
const MAX_NAME_LENGTH = 80

/**
 * Characters that cannot appear in a file name on at least one common system.
 */
const ILLEGAL_CHARACTERS = '<>:"/\\|?*'

/**
 * Names that Windows will not accept for a file, whatever the extension.
 */
const RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

/**
 * Makes a safe file name from a title: characters that are not allowed are dropped, runs of spaces
 * become one, the name is shortened, and trailing dots and spaces, which Windows removes, are cut.
 *
 * @param title The title to name the file after, which may be empty.
 * @param extension The extension without the dot, such as `zip`.
 * @returns The file name, such as `Echoing Cistern.zip`. A title with nothing usable gives `dungeon`.
 */
export function fileNameFor(title: string, extension: string): string {
  const cleaned = Array.from(title)
    .filter((character) => character.charCodeAt(0) >= 32 && !ILLEGAL_CHARACTERS.includes(character))
    .join('')
  const shortened = Array.from(cleaned.replace(/\s+/g, ' ').trim())
    .slice(0, MAX_NAME_LENGTH)
    .join('')
    .replace(/[. ]+$/, '')
  const base = shortened === '' ? 'dungeon' : shortened
  return `${RESERVED_NAMES.test(base) ? '_' : ''}${base}.${extension}`
}

/**
 * Names a backup file after the day it was made, in the person's own time zone.
 *
 * @param now The time of the backup.
 * @returns A name such as `unto-the-depths-backup-2026-12-07.zip`.
 */
export function backupFileName(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `unto-the-depths-backup-${now.getFullYear()}-${month}-${day}.zip`
}
