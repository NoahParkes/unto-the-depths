import type { Dungeon } from '@utd/core'

/**
 * A dungeon bundled with the app for people to copy and start from.
 *
 * @argument id A short, stable identifier.
 * @argument title The dungeon's name.
 * @argument summary What it is, in a sentence or two.
 * @argument credit Where it comes from.
 * @argument create Builds a fresh copy of the dungeon each time it is called.
 */
export interface ExampleDungeon {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly credit: string
  create(): Dungeon
}
