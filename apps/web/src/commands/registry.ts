import {
  formatShortcut,
  matchesShortcut,
  parseShortcut,
  shortcutsConflict,
  type KeyEventLike,
  type ParsedShortcut,
  type Platform,
} from './shortcuts.ts'

/**
 * Something the person can do, which menus, shortcuts and the command palette all offer.
 *
 * @argument id A unique, stable identifier, such as `room.add-east`.
 * @argument label The name shown in menus and the palette.
 * @argument description A sentence about what it does, for tooltips and help, if any.
 * @argument group What it belongs to, such as `Room`, used to organise the palette.
 * @argument shortcut The keyboard shortcut, written as in {@link parseShortcut}, if it has one.
 * @argument isEnabled Whether it can be used right now. When it is missing, it always can.
 * @argument allowInTextEntry Whether its shortcut also works while the cursor is in a text field. Leave it off for shortcuts such as undo, so the browser's own text undo works there.
 * @argument run What it does.
 */
export interface Command {
  readonly id: string
  readonly label: string
  readonly description?: string | undefined
  readonly group: string
  readonly shortcut?: string | undefined
  readonly isEnabled?: (() => boolean) | undefined
  readonly allowInTextEntry?: boolean | undefined
  readonly run: () => void
}

/**
 * A registered command together with its shortcut, read once.
 *
 * @argument command The command.
 * @argument shortcut Its parsed shortcut, or undefined if it has none.
 */
interface Entry {
  readonly command: Command
  readonly shortcut: ParsedShortcut | undefined
}

/**
 * The list of commands the app offers.
 */
export interface CommandRegistry {
  /**
   * Adds a command.
   *
   * @param command The command to add.
   * @returns A function that removes it again, for use when a screen that owns it goes away.
   * @throws {RangeError} If the ID or label is blank, the ID is already used, the shortcut is not valid or another command already uses it.
   */
  register(command: Command): () => void

  /**
   * Lists the commands in the order they were added.
   *
   * @returns The commands. The same array is returned until the list changes.
   */
  list(): readonly Command[]

  /**
   * Finds a command by its ID.
   *
   * @param id The command's ID.
   * @returns The command, or undefined if there is none.
   */
  get(id: string): Command | undefined

  /**
   * Tells whether a command exists and can be used right now.
   *
   * @param id The command's ID.
   * @returns True if it can be run.
   */
  isEnabled(id: string): boolean

  /**
   * Runs a command, if it exists and is enabled.
   *
   * @param id The command's ID.
   * @returns True if the command ran.
   */
  run(id: string): boolean

  /**
   * Finds the enabled command that a key press is the shortcut for.
   *
   * @param event The keyboard event.
   * @param platform The platform, which decides what `Mod` means.
   * @returns The command, or undefined if no enabled command matches.
   */
  findByKeyEvent(event: KeyEventLike, platform: Platform): Command | undefined

  /**
   * Writes a command's shortcut the way a platform shows it, for tooltips and menus.
   *
   * @param id The command's ID.
   * @param platform The platform.
   * @returns The text, or undefined if the command is unknown or has no shortcut.
   */
  shortcutLabel(id: string, platform: Platform): string | undefined

  /**
   * Asks to be told whenever commands are added or removed.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void
}

/**
 * Creates an empty command registry.
 *
 * @returns The registry.
 */
export function createCommandRegistry(): CommandRegistry {
  let entries: readonly Entry[] = []
  let commands: readonly Command[] = []
  const listeners = new Set<() => void>()

  /**
   * Replaces the entries and tells listeners.
   *
   * @param next The new entries.
   */
  function setEntries(next: readonly Entry[]): void {
    entries = next
    commands = next.map((entry) => entry.command)
    for (const listener of [...listeners]) listener()
  }

  /**
   * Finds the entry for a command ID.
   *
   * @param id The command's ID.
   * @returns The entry, or undefined.
   */
  function find(id: string): Entry | undefined {
    return entries.find((entry) => entry.command.id === id)
  }

  /**
   * Tells whether an entry's command can be used now.
   *
   * @param entry The entry.
   * @returns True if the command has no enabled check, or the check passes.
   */
  function enabled(entry: Entry): boolean {
    return entry.command.isEnabled?.() ?? true
  }

  return {
    /**
     * Adds a command.
     *
     * @param command The command to add.
     * @returns A function that removes it again.
     */
    register(command) {
      if (command.id.trim() === '' || command.label.trim() === '') {
        throw new RangeError('A command needs an ID and a label')
      }
      if (find(command.id) !== undefined) {
        throw new RangeError(`A command '${command.id}' is already registered`)
      }

      const shortcut = command.shortcut === undefined ? undefined : parseShortcut(command.shortcut)
      if (shortcut !== undefined) {
        const clash = entries.find(
          (entry) => entry.shortcut !== undefined && shortcutsConflict(entry.shortcut, shortcut),
        )
        if (clash !== undefined) {
          throw new RangeError(`'${command.shortcut}' is already used by '${clash.command.id}'`)
        }
      }

      const entry: Entry = { command, shortcut }
      setEntries([...entries, entry])
      return () => {
        if (entries.includes(entry)) setEntries(entries.filter((candidate) => candidate !== entry))
      }
    },

    /**
     * Lists the commands in the order they were added.
     *
     * @returns The commands.
     */
    list() {
      return commands
    },

    /**
     * Finds a command by its ID.
     *
     * @param id The command's ID.
     * @returns The command, or undefined.
     */
    get(id) {
      return find(id)?.command
    },

    /**
     * Tells whether a command exists and can be used right now.
     *
     * @param id The command's ID.
     * @returns True if it can be run.
     */
    isEnabled(id) {
      const entry = find(id)
      return entry !== undefined && enabled(entry)
    },

    /**
     * Runs a command, if it exists and is enabled.
     *
     * @param id The command's ID.
     * @returns True if it ran.
     */
    run(id) {
      const entry = find(id)
      if (entry === undefined || !enabled(entry)) return false
      entry.command.run()
      return true
    },

    /**
     * Finds the enabled command a key press is the shortcut for.
     *
     * @param event The keyboard event.
     * @param platform The platform.
     * @returns The command, or undefined.
     */
    findByKeyEvent(event, platform) {
      return entries.find(
        (entry) =>
          entry.shortcut !== undefined &&
          enabled(entry) &&
          matchesShortcut(entry.shortcut, event, platform),
      )?.command
    },

    /**
     * Writes a command's shortcut for a platform.
     *
     * @param id The command's ID.
     * @param platform The platform.
     * @returns The text, or undefined.
     */
    shortcutLabel(id, platform) {
      const shortcut = find(id)?.shortcut
      return shortcut === undefined ? undefined : formatShortcut(shortcut, platform)
    },

    /**
     * Asks to be told about changes.
     *
     * @param listener Called after each change.
     * @returns A function that stops the notifications.
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
