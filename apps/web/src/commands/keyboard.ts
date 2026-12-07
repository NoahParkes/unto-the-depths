import type { Command } from './registry.ts'
import type { KeyEventLike } from './shortcuts.ts'

/**
 * The parts of an element that decide whether typing in it is text entry.
 *
 * @argument tagName The element's tag name, such as `INPUT`.
 * @argument isContentEditable Whether the element's text can be edited.
 */
export interface KeyTargetLike {
  readonly tagName: string
  readonly isContentEditable: boolean
}

/**
 * The elements where plain keys are for typing or choosing, and must not be taken as shortcuts.
 */
const TEXT_ENTRY_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/**
 * Tells whether a key press came from somewhere the person types or chooses.
 *
 * @param target The element that had focus, or null if there was none.
 * @returns True for text fields, selects and editable text.
 */
export function isTextEntryTarget(target: KeyTargetLike | null): boolean {
  if (target === null) return false
  return TEXT_ENTRY_TAGS.has(target.tagName.toUpperCase()) || target.isContentEditable
}

/**
 * Decides whether a key press may trigger a shortcut. Presses during input-method typing are never
 * shortcuts, and in a text field only presses that include Ctrl, Cmd or Alt are, so ordinary typing
 * is never taken over.
 *
 * @param event The keyboard event.
 * @param target The element that had focus.
 * @returns True if shortcuts should be considered.
 */
export function shouldHandleKey(event: KeyEventLike, target: KeyTargetLike | null): boolean {
  if (event.isComposing === true) return false
  if (!isTextEntryTarget(target)) return true
  return event.ctrlKey || event.metaKey || event.altKey
}

/**
 * Decides whether a command whose shortcut was pressed may run. In a text field only commands that
 * opt in may, so that keys such as the browser's own undo keep working while typing.
 *
 * @param command The command, or anything with its text-entry choice.
 * @param target The element that had focus.
 * @returns True if the command may run.
 */
export function commandMayRun(
  command: Pick<Command, 'allowInTextEntry'>,
  target: KeyTargetLike | null,
): boolean {
  return !isTextEntryTarget(target) || command.allowInTextEntry === true
}
