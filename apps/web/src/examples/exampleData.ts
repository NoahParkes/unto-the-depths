import { createEchoingCisternFixture } from '@utd/core'
import type { ExampleDungeon } from './types.ts'

/**
 * The example dungeons. This file is only loaded when the Examples page opens, so the data costs
 * nothing on the first load.
 */
export const EXAMPLE_DUNGEONS: readonly ExampleDungeon[] = [
  {
    id: 'echoing-cistern',
    title: 'Echoing Cistern',
    summary:
      'A First Day dungeon of twelve rooms for 16 to 20 commoners: a sewer cistern under a harbour city, with crocodiles, a trapped boiler, a rat-charmed altar and a singing siren.',
    credit:
      'Based on the Trespasser: Dark Fantasy Tactics adventure Echoing Cistern. The descriptions here are short summaries in other words.',
    create: createEchoingCisternFixture,
  },
]
