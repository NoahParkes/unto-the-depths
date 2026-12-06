import { describe, expect, it } from 'vitest'
import { createCommandRegistry, type Command } from './registry.ts'
import type { KeyEventLike } from './shortcuts.ts'

/**
 * Builds a command, with changes applied on top. It does nothing when run.
 *
 * @param id The command's ID.
 * @param changes Fields to replace.
 * @returns The command.
 */
function command(id: string, changes: Partial<Command> = {}): Command {
  return { id, label: id.toUpperCase(), group: 'Test', run: () => undefined, ...changes }
}

/**
 * Builds a keyboard event.
 *
 * @param key The key's value.
 * @param changes Fields to replace.
 * @returns The event.
 */
function keyEvent(key: string, changes: Partial<KeyEventLike> = {}): KeyEventLike {
  return {
    key,
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...changes,
  }
}

describe('createCommandRegistry', () => {
  it('lists commands in the order they were added, and finds them by ID', () => {
    const registry = createCommandRegistry()
    const a = command('a')
    const b = command('b')
    registry.register(a)
    registry.register(b)

    expect(registry.list()).toEqual([a, b])
    expect(registry.get('b')).toBe(b)
    expect(registry.get('missing')).toBeUndefined()
  })

  it('rejects a blank ID or label, a repeated ID, an invalid shortcut and a shortcut already in use', () => {
    const registry = createCommandRegistry()
    registry.register(command('undo', { shortcut: 'Mod+Z' }))

    expect(() => registry.register(command(''))).toThrow(RangeError)
    expect(() => registry.register(command('x', { label: '  ' }))).toThrow(RangeError)
    expect(() => registry.register(command('undo'))).toThrow(RangeError)
    expect(() => registry.register(command('bad', { shortcut: 'Hyper+K' }))).toThrow(RangeError)
    expect(() => registry.register(command('other', { shortcut: 'Ctrl+Z' }))).toThrow("'undo'")
    expect(registry.list()).toHaveLength(1)
  })

  it('removes a command when asked, which frees its ID and its shortcut', () => {
    const registry = createCommandRegistry()
    const remove = registry.register(command('undo', { shortcut: 'Mod+Z' }))

    remove()
    remove()

    expect(registry.list()).toEqual([])
    expect(() => registry.register(command('undo', { shortcut: 'Mod+Z' }))).not.toThrow()
  })

  it('runs a command that exists and is enabled, and reports whether it did', () => {
    const registry = createCommandRegistry()
    let runs = 0
    let enabled = true
    registry.register(
      command('go', {
        isEnabled: () => enabled,
        run: () => {
          runs += 1
        },
      }),
    )

    expect(registry.run('go')).toBe(true)
    enabled = false
    expect(registry.run('go')).toBe(false)
    expect(registry.isEnabled('go')).toBe(false)
    expect(registry.run('missing')).toBe(false)
    expect(registry.isEnabled('missing')).toBe(false)
    expect(runs).toBe(1)
  })

  it('finds the enabled command whose shortcut a key press is', () => {
    const registry = createCommandRegistry()
    let enabled = true
    registry.register(command('undo', { shortcut: 'Mod+Z', isEnabled: () => enabled }))
    registry.register(command('notice', { shortcut: 'Alt+Shift+N' }))

    const press = keyEvent('z', { ctrlKey: true })
    expect(registry.findByKeyEvent(press, 'other')?.id).toBe('undo')
    expect(registry.findByKeyEvent(keyEvent('z', { metaKey: true }), 'mac')?.id).toBe('undo')
    expect(registry.findByKeyEvent(keyEvent('q'), 'other')).toBeUndefined()

    enabled = false
    expect(registry.findByKeyEvent(press, 'other')).toBeUndefined()
  })

  it('writes a command shortcut for each platform, and nothing for a command without one', () => {
    const registry = createCommandRegistry()
    registry.register(command('redo', { shortcut: 'Mod+Shift+Z' }))
    registry.register(command('plain'))

    expect(registry.shortcutLabel('redo', 'other')).toBe('Ctrl+Shift+Z')
    expect(registry.shortcutLabel('redo', 'mac')).toBe('⇧⌘Z')
    expect(registry.shortcutLabel('plain', 'other')).toBeUndefined()
    expect(registry.shortcutLabel('missing', 'other')).toBeUndefined()
  })

  it('tells subscribers when commands are added or removed, until they unsubscribe, and keeps the same list between changes', () => {
    const registry = createCommandRegistry()
    let calls = 0
    const unsubscribe = registry.subscribe(() => {
      calls += 1
    })

    const remove = registry.register(command('a'))
    const before = registry.list()
    expect(registry.list()).toBe(before)
    remove()
    expect(calls).toBe(2)
    expect(registry.list()).not.toBe(before)

    unsubscribe()
    registry.register(command('b'))
    expect(calls).toBe(2)
  })
})
