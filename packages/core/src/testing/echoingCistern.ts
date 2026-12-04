import type { Cell } from '../grid'
import type { Check } from '../schema/check'
import type { Dungeon } from '../schema/dungeon'
import type { CreatureRef, Feature } from '../schema/feature'
import type { Part } from '../schema/part'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'

/**
 * A pair of room numbers joined by a passageway.
 */
type Connection = readonly [number, number]

/**
 * Every connection between rooms in the module, by room number, as read from its printed signs.
 * It contains a loop of five rooms (1, 2, 4, 7 and 6), which cannot be drawn on a grid where
 * connected rooms must be neighbours, so {@link ECHOING_CISTERN_OMITTED} lists the one left out.
 */
export const ECHOING_CISTERN_CONNECTIONS: readonly Connection[] = [
  [1, 2],
  [1, 5],
  [1, 6],
  [2, 3],
  [2, 4],
  [4, 7],
  [4, 10],
  [5, 8],
  [5, 11],
  [6, 7],
  [8, 9],
  [9, 12],
  [10, 12],
]

/**
 * The connections that the fixture leaves out because they cannot be drawn on the grid.
 */
export const ECHOING_CISTERN_OMITTED: readonly Connection[] = [[4, 7]]

/**
 * Returns the connections that the fixture draws: all of them except the omitted ones.
 *
 * @returns The connections as pairs of room numbers.
 */
export function getEchoingCisternDrawnConnections(): Connection[] {
  return ECHOING_CISTERN_CONNECTIONS.filter(
    ([a, b]) => !ECHOING_CISTERN_OMITTED.some(([x, y]) => x === a && y === b),
  )
}

/**
 * Builds a check.
 *
 * @param ability The ability the check is based on.
 * @param skill The skill applied to the check.
 * @param extra The target number and tags, when the module gives them.
 * @returns The check.
 */
function check(
  ability: Check['ability'],
  skill: string,
  extra: { target?: number; tags?: string[] } = {},
): Check {
  return { ability, skill, tags: [], ...extra }
}

/**
 * Builds a note part.
 *
 * @param id The part's ID.
 * @param text The note.
 * @returns The part.
 */
function note(id: string, text: string): Part {
  return { id, kind: 'note', text }
}

/**
 * Builds an item part.
 *
 * @param id The part's ID.
 * @param name The item's name.
 * @param extra Its statistics and treasure value, when the module gives them.
 * @returns The part.
 */
function item(id: string, name: string, extra: { text?: string; value?: number } = {}): Part {
  return { id, kind: 'item', name, ...extra }
}

/**
 * Builds a trigger, effect or disarm part.
 *
 * @param id The part's ID.
 * @param kind Which kind of part to build.
 * @param text What happens.
 * @param withCheck A check that applies, if any.
 * @returns The part.
 */
function step(
  id: string,
  kind: 'trigger' | 'effect' | 'disarm',
  text: string,
  withCheck?: Check,
): Part {
  return withCheck === undefined ? { id, kind, text } : { id, kind, text, check: withCheck }
}

/**
 * Builds a plain detail feature.
 *
 * @param id The feature's ID.
 * @param title The feature's name.
 * @param text A short description.
 * @param parts Its structured details.
 * @returns The feature.
 */
function detail(id: string, title: string, text: string, parts: Part[] = []): Feature {
  return { id, kind: 'detail', title, text, trapped: false, parts }
}

/**
 * Builds a booby-trapped detail feature.
 *
 * @param id The feature's ID.
 * @param title The feature's name.
 * @param text A short description.
 * @param parts Its structured details.
 * @returns The feature.
 */
function trappedDetail(id: string, title: string, text: string, parts: Part[] = []): Feature {
  return { id, kind: 'detail', title, text, trapped: true, parts }
}

/**
 * Builds a room trap feature.
 *
 * @param id The feature's ID.
 * @param title The trap's name.
 * @param hidden The successes needed to spot it.
 * @param text A short description.
 * @param parts Its structured details.
 * @returns The feature.
 */
function roomTrap(
  id: string,
  title: string,
  hidden: number,
  text: string,
  parts: Part[] = [],
): Feature {
  return { id, kind: 'roomTrap', title, text, hidden, parts }
}

/**
 * Builds an encounter feature.
 *
 * @param id The feature's ID.
 * @param title The encounter's name.
 * @param creatures The creatures involved.
 * @param text A short description.
 * @returns The feature.
 */
function encounter(id: string, title: string, creatures: CreatureRef[], text: string): Feature {
  return { id, kind: 'encounter', title, text, creatures, parts: [] }
}

/**
 * Builds a room. Its ID is `r` followed by its number.
 *
 * @param number The room's number in the module.
 * @param title The room's name.
 * @param description A short description of the room.
 * @param dark Whether the room is without light.
 * @param cell The room's place on the grid.
 * @param features The room's features, in the order the module lists them.
 * @returns The room.
 */
function room(
  number: number,
  title: string,
  description: string,
  dark: boolean,
  cell: Cell,
  features: Feature[],
): Room {
  return { id: `r${number}`, title, description, dark, cell, features }
}

/**
 * Builds a passageway between two rooms. Its ID is `p` followed by the two room numbers.
 *
 * @param a The number of the room at the first end.
 * @param b The number of the room at the second end.
 * @param signA The sign shown in the first room, or empty if the module prints none.
 * @param signB The sign shown in the second room, or empty if the module prints none.
 * @returns The passageway.
 */
function passage(a: number, b: number, signA = '', signB = ''): Passageway {
  return {
    id: `p${a}-${b}`,
    ends: [
      { roomId: `r${a}`, sign: { text: signA, hints: [] } },
      { roomId: `r${b}`, sign: { text: signB, hints: [] } },
    ],
  }
}

/**
 * Builds the Echoing Cistern, a First Day dungeon of twelve rooms, as a dungeon document. Names,
 * numbers, flags, check targets and item statistics follow the module, but descriptions are short
 * summaries in other words, so this tests structure and does not reproduce the published text.
 * A new object is returned on every call.
 *
 * @returns The dungeon, with rooms `r1` to `r12` numbered in that order.
 */
export function createEchoingCisternFixture(): Dungeon {
  const rooms = [
    room(
      1,
      'Slimy Crossroads',
      'A rounded chamber built around a deep, foul well, with tunnels heading west, north and east.',
      true,
      { col: 0, row: 0 },
      [
        roomTrap(
          '1a',
          'Well of Filth',
          2,
          'The well is far deeper than it looks; keeping clear of the centre avoids it.',
          [
            step(
              '1a.1',
              'trigger',
              'A random commoner is dragged under the slime.',
              check('MIGHT', 'ATHLETICS'),
            ),
            step(
              '1a.2',
              'effect',
              'On a failed group check the victim takes 2d6 damage, then surfaces with a helm.',
            ),
            item('1a.3', 'helm', { text: 'L, +1 AR, d8' }),
          ],
        ),
        detail('1b', 'Corpse', 'A dead woman is slumped in a corner with a few belongings.', [
          item('1b.1', 'high boots', { text: 'L, +1 AR, d8' }),
          item('1b.2', 'torch', { text: 'd6' }),
          item('1b.3', 'dagger', { text: 'd4, melee/missile 4, confer bleeding 4' }),
        ]),
        detail('1c', 'Ladder', 'A ladder climbs to a sealed stone ceiling that cannot be broken.'),
      ],
    ),
    room(
      2,
      'Eastern Passage',
      'The east tunnel turns into slick stairs beside a dripping pipe and a rusted door.',
      true,
      { col: 1, row: 0 },
      [
        trappedDetail(
          '2a',
          'Iron Door',
          'A crossbow above the door is aimed at anyone who tampers with it. The door leads to the hideout.',
          [step('2a.1', 'trigger', 'Tampering without disarming it earns 1d8 damage.')],
        ),
        trappedDetail(
          '2b',
          'Plague Rat Pipe',
          'A rat guards a box inside the pipe, within reach.',
          [
            step('2b.1', 'disarm', 'Calm or shoo the rat.', check('SPIRIT', 'NATURE')),
            step('2b.2', 'effect', 'The bite deals 1d4 damage and confers weak 4 (lasting).'),
            item('2b.3', 'potion of healing', { text: 'restores 2d6 hit points' }),
          ],
        ),
      ],
    ),
    room(
      3,
      'Highboots Hideout',
      "A smugglers' den: an old workshop with a note board, a chest and empty weapon racks.",
      true,
      { col: 1, row: -1 },
      [
        detail(
          '3a',
          'Crossbow',
          'Once the trap is dealt with, the crossbow above the door can be taken.',
          [
            item('3a.1', 'crude crossbow', {
              text: '1d8, missile 10, two-handed, confer bleeding 4',
            }),
          ],
        ),
        detail('3b', 'Chest', 'A large chest holds useful gear.', [
          item('3b.1', 'rope and grappling hook', { text: '50 feet of rope' }),
          item('3b.2', 'gloves', { text: 'L, +0 AR, d8 AD' }),
        ]),
        detail(
          '3c',
          'Note Board',
          'Smugglers pin messages here, along with a lump of wax for earplugs.',
          [note('3c.1', 'The wax makes two sets of earplugs.')],
        ),
        detail('3d', 'Torch', 'An unlit torch is stuck fast in a wall sconce.', [
          note('3d.1', 'Smashing it free has a target of 14, but a shadow breaks the torch.'),
        ]),
        detail('3e', 'Campfire', 'Ashes sit beneath a ceiling grate beside a crude cooking set.'),
      ],
    ),
    room(
      4,
      'Boiler Room',
      'A neglected but working boiler rattles under pressure and lights the room orange; a skeleton lies before it.',
      false,
      { col: 2, row: 0 },
      [
        roomTrap(
          '4a',
          'Exploding Boiler',
          2,
          'The room is full of steam and the boiler is about to burst.',
          [
            step(
              '4a.1',
              'trigger',
              'A blast of steam fills the room.',
              check('AGILITY', 'ACROBATICS'),
            ),
            step(
              '4a.2',
              'effect',
              'Each mob that fails loses a random commoner to 1d4 damage and blindness.',
            ),
          ],
        ),
        detail('4b', 'Skeleton', 'A dead labourer lies clutching something.', [
          item('4b.1', "craftsman's hammer", {
            text: 'as a crude war hammer: d6, melee, confer weak 2',
          }),
        ]),
      ],
    ),
    room(
      5,
      'River of Filth',
      'Waist-high sewage pours in through a grate on the north wall and runs south over a ledge.',
      true,
      { col: 0, row: 1 },
      [
        encounter(
          '5a',
          'Sickly Crocodiles',
          [{ name: 'Sickly Crocodile', count: 2 }],
          'Two famished crocodiles lurk in the dark on the far side of the river.',
        ),
        detail(
          '5b',
          'River of Filth',
          'Difficult terrain that harms anyone who ends a turn in it.',
          [
            step('5b.1', 'effect', 'Anyone who ends a turn inside takes 1 damage.'),
            step(
              '5b.2',
              'trigger',
              'Ending a turn in the water risks being swept over the falls.',
              check('MIGHT', 'ATHLETICS'),
            ),
            step('5b.3', 'effect', 'Swept creatures take 2d6 falling damage.'),
          ],
        ),
        detail('5c', 'Chest', 'A heavy iron-bound chest, locked.', [
          note('5c.1', 'Picking it has a target of 14; smashing it open has a target of 16.'),
          item('5c.2', 'bag of gems', { value: 3 }),
          item('5c.3', 'sword', { text: 'd8, melee, confer unguarded 2' }),
          item('5c.4', 'chainmail', { text: 'H, +2 AR, d8 AD' }),
          item('5c.5', 'round shield', { text: '+2 AR, d6 AD' }),
        ]),
        detail('5d', 'Corpse', 'A rat catcher, half eaten by the crocodiles.', [
          item('5d.1', 'rat-stick', { text: 'd8, melee, two-handed, extra damage to rats' }),
        ]),
      ],
    ),
    room(
      6,
      "Tunnel Blesser's Altar",
      'A fountain dressed as an altar overflows into a stream; torches burn and incense smoulders.',
      false,
      { col: -1, row: 0 },
      [
        encounter(
          '6a',
          'Rat Swarms',
          [{ name: 'Rat Swarm', count: 3 }],
          'Entranced rats carry a dead robed figure up the steps and ignore the party unless attacked.',
        ),
        detail('6b', 'Fountain', 'Clean, restorative water that helps each commoner once.', [
          {
            id: '6b.1',
            kind: 'check',
            check: check('AGILITY', 'NATURE', { target: 16, tags: ['DAUNTING'] }),
            text: 'Catching one of the pale salmon.',
          },
        ]),
        detail('6c', 'Incense', 'One stick burns, masking the sewer smell.', [
          item('6c.1', 'spare incense', { value: 1 }),
        ]),
        detail('6d', 'Torches', 'Two burning torches flank the fountain and can be taken.'),
      ],
    ),
    room(
      7,
      'Overflowing Bridge',
      'A railless bridge crosses a deep shaft under moonlight from a grate far above.',
      false,
      { col: -1, row: -1 },
      [
        encounter(
          '7a',
          'Sewer Bats',
          [{ name: 'Sewer Bat', count: 3 }],
          'Hunting at this hour, the bats attack anyone who gives them the chance.',
        ),
        detail(
          '7b',
          'Overflowing Bridge',
          'Water spills over the bridge, making it difficult terrain.',
          [step('7b.1', 'effect', 'A creature pushed off falls 50 feet and takes 5d6 damage.')],
        ),
        detail('7c', 'Rope', 'A rope hangs from a hook down the side of the shaft.'),
      ],
    ),
    room(
      8,
      'Western Passage',
      'Three alcoves feed streams into a passage with a partly collapsed wall and a plank crossing north.',
      true,
      { col: 0, row: 2 },
      [
        detail(
          '8a',
          'Left-Most Pipe',
          'A dagger and a candle sit by the pipe, watched by a motionless rat.',
          [
            item('8a.1', 'dagger', { text: '1d4, melee/missile 4, confer bleeding 4' }),
            item('8a.2', 'candle', { text: 'light in a burst 2, d6 depletion die' }),
          ],
        ),
        detail('8b', 'Middle Pipe', 'A spider has spun a large web over this pipe.'),
        detail('8c', 'Right-Most Pipe', 'A key to the cistern hangs on a hook just inside.', [
          item('8c.1', 'key to the Echoing Cistern'),
        ]),
        detail(
          '8d',
          'Collapsed Wall',
          'A narrow crack leads into the river chamber, and something there bites.',
          [
            step('8d.1', 'trigger', 'Reaching through draws a crocodile snap.'),
            step('8d.2', 'effect', 'On a hit the arm takes 1d6 damage and is lost.'),
            note(
              '8d.3',
              'Smashing the crack wider has a target of 14 and disturbs the crocodiles.',
            ),
          ],
        ),
      ],
    ),
    room(
      9,
      'Crumbling Stairwell',
      'A broken stair and a cage of corpses fill the chamber; stairs go south and a passage leads east.',
      true,
      { col: 1, row: 2 },
      [
        encounter(
          '9a',
          'Accursed Amalgam',
          [{ name: 'Accursed Amalgam' }],
          'The amalgam is always hostile to the living.',
        ),
        trappedDetail(
          '9b',
          'Broken Stair',
          'A small chest sits atop a stair on the verge of collapse.',
          [
            note('9b.1', 'It cannot be disarmed, only climbed with care: target 12.'),
            step(
              '9b.2',
              'effect',
              'The stair collapses for 4d10 damage below and 1d6 on or near it.',
            ),
            item('9b.3', 'bag of silver pieces', { value: 3 }),
            item('9b.4', 'random magic item'),
          ],
        ),
        detail(
          '9c',
          'Corpses',
          'Bodies pile along the walls as difficult terrain, with nothing of value.',
        ),
      ],
    ),
    room(
      10,
      'Splintering Bridge',
      'Loose planks lie across a stretch of sewer channel, some already swept away.',
      true,
      { col: 2, row: 1 },
      [
        roomTrap('10a', 'Rotten Planks', 3, 'Close inspection shows the planks are rotting.', [
          step(
            '10a.1',
            'disarm',
            'Layering the planks makes a surface solid enough to cross one at a time.',
          ),
          step(
            '10a.2',
            'trigger',
            'The first commoner to cross without rearranging them risks a fall.',
            check('AGILITY', 'ACROBATICS'),
          ),
          step(
            '10a.3',
            'effect',
            'The faller takes 1d4 damage and is swept to the desolate rocks.',
          ),
        ]),
        detail('10b', 'Pipe Mouth', 'A rebel left a slimy box of explosives on a rocky outcrop.', [
          item('10b.1', 'blasting bomb', { text: '3d6 damage in a blast 3' }),
          item('10b.2', 'shrapnel bomb', { text: '4 terrain damage in a blast 3' }),
        ]),
      ],
    ),
    room(
      11,
      'Desolate Rocks',
      'A pile of slimy ruined stone where the sewer ducts meet, reached only by being swept here.',
      true,
      { col: -1, row: 1 },
      [
        detail('11a', 'Corpse', 'A headless body has a greatsword strapped to its back.', [
          {
            id: '11a.1',
            kind: 'check',
            check: check('MIGHT', 'TINKERING', { target: 14, tags: ['COSTLY'] }),
            text: 'Freeing the slippery buckle.',
          },
          item('11a.2', 'greatsword', { text: 'd10, melee, two-handed, confer unguarded 2' }),
        ]),
      ],
    ),
    room(
      12,
      'Echoing Cistern',
      'A vaulted chamber glows green around a pool where a siren sings to an enthralled crowd of rats.',
      false,
      { col: 2, row: 2 },
      [
        encounter(
          '12a',
          'The Tainted Siren',
          [
            { name: 'Tainted Siren' },
            { name: 'Whiptail Rat', count: 2 },
            { name: 'Rat Swarm', count: 2 },
          ],
          'The siren and her rats turn on any intruders.',
        ),
        detail('12b', 'West Planks', 'These planks are sturdy and dry.'),
        trappedDetail('12c', 'East Plank', 'This plank is splintering and may give way.', [
          step(
            '12c.1',
            'trigger',
            'Anything larger than a rat must cross safely.',
            check('AGILITY', 'ACROBATICS', { target: 14 }),
          ),
          step('12c.2', 'effect', 'Failure means 1d4 damage and a swim in the water.'),
        ]),
        detail('12d', 'Chest', "The siren's waterlogged treasure chest sits on the balcony.", [
          item('12d.1', 'antique helm', { text: 'L, +1 AR, D8 AD' }),
          item('12d.2', 'silver mirror', { value: 3 }),
          item('12d.3', 'waterlogged sheet music'),
        ]),
      ],
    ),
  ]

  const passages = [
    passage(
      1,
      2,
      'A thin trickle comes from the east tunnel, which bends north toward flickering light.',
      'The tunnel bends west; trickling water and a sea breeze drift from that way.',
    ),
    passage(
      1,
      5,
      'The strongest current flows in from the north, and rushing water can be heard.',
      'Rapid water drops down a steep slope toward a grate.',
    ),
    passage(
      1,
      6,
      'Incense and the chittering of rats come from the west tunnel.',
      'Water drains south through a huge pipe that opens onto the harbour.',
    ),
    passage(2, 3),
    passage(2, 4, 'Stairs lead north toward flickering light and the groan of machinery.'),
    passage(
      4,
      10,
      'A huge locked iron door warns visitors away.',
      'A heavy iron door, damp and warm to the touch.',
    ),
    passage(5, 8, 'A crack in the wall, wide enough for an arm, could be smashed open.'),
    passage(
      5,
      11,
      'One iron bar has fallen away, leaving a gap against a powerful current.',
      'Iron bars filter debris from the water, and one has broken away.',
    ),
    passage(
      6,
      7,
      'Dark water runs down slick steps to the north, and bats squeak ahead.',
      'Water runs down slick steps to the south, past flickering torchlight.',
    ),
    passage(
      8,
      9,
      'Planks cross a river of sludge to steps leading up, and a stench of death comes from beyond.',
    ),
    passage(
      9,
      12,
      'A pool of blood trails from the east tunnel, and a song echoes.',
      'A blood trail leads to the stairwell and the exit.',
    ),
    passage(10, 12, 'Stairs lead up toward a sickly green glow and lovely voices.'),
  ]

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: 'echoing-cistern',
    title: 'Echoing Cistern',
    hostilityTier: 0,
    overview: {
      premise:
        'A prison barge founders at a harbour, and the survivors must find the way to the surface through a sewer cistern.',
      adapting: 'The setting can be reworked as a tainted spring, tidal caves or a ruin.',
      specialRules: [
        {
          id: 's1',
          title: 'The Rats Guide It',
          text: 'Observant commoners notice glowing-eyed rats steering the ship toward the pipe.',
        },
        {
          id: 's2',
          title: 'Prison Ship Crewmates',
          text: 'Soldiers and sailors were guards; the ordeal has eased tensions with the prisoners.',
        },
        {
          id: 's3',
          title: "The Guards' Equipment",
          text: 'The commoners hold two crude swords, a lantern and a bottle of lantern fuel.',
        },
      ],
    },
    roomOrder: rooms.map((entry) => entry.id),
    rooms: Object.fromEntries(rooms.map((entry) => [entry.id, entry])),
    passageways: Object.fromEntries(passages.map((entry) => [entry.id, entry])),
  }
}
