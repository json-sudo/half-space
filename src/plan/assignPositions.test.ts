import { describe, expect, it } from 'vitest'
import { getFormationsForMode, type Mode } from '../formations/formationsForMode'
import { getFormationPositions } from '../formations/playerPositions'
import type { Phase, PositionId } from '../formations/schemas'
import { getStartingCoordinates } from '../formations/startingCoordinates'
import { assignPositions, type AssignablePlayer, type Target } from './assignPositions'
import { deepFreeze } from './testHelpers'

const DEFENDERS: readonly PositionId[] = ['DL', 'DC', 'DR', 'WBL', 'WBR']

const benchPlayer: AssignablePlayer = { position: null, measuredFrom: null }

function formationTargets(formationId: string, mode: Mode, phase: Phase) {
  const teamPositions = getFormationPositions(formationId, { hasGoalkeeper: mode === 'fm' })

  return teamPositions.map((position) => ({ position, coordinates: getStartingCoordinates(teamPositions, position, phase) }))
}

function changeFormation(fromId: string, toId: string, mode: Mode, phase: Phase) {
  const before = formationTargets(fromId, mode, phase)
  const after = formationTargets(toId, mode, phase)
  const players = before.map(({ position, coordinates }) => ({ position, measuredFrom: coordinates }))
  const assigned = assignPositions(players, after)

  return before.map(({ position }, playerIndex) => ({
    from: position.position,
    targetIndex: assigned[playerIndex],
    to: after[assigned[playerIndex] ?? -1]?.position.position,
  }))
}

function everyChange(mode: Mode) {
  const ids = getFormationsForMode(mode).map(({ id }) => id)

  return ids.flatMap((fromId) => ids.filter((toId) => toId !== fromId).map((toId) => ({ fromId, toId })))
}

function listPositionIds(formationId: string, mode: Mode): PositionId[] {
  return getFormationPositions(formationId, { hasGoalkeeper: mode === 'fm' }).map(({ position }) => position)
}

function countIn(positionIds: readonly PositionId[], wantedId: PositionId): number {
  return positionIds.filter((positionId) => positionId === wantedId).length
}

function countMostWhoCanKeep(fromId: string, toId: string, mode: Mode): number {
  const before = listPositionIds(fromId, mode)
  const after = listPositionIds(toId, mode)

  return [...new Set(before)].reduce((total, positionId) => total + Math.min(countIn(before, positionId), countIn(after, positionId)), 0)
}

function swapsDefenderAndStriker(from: PositionId, to: PositionId | undefined): boolean {
  return (from === 'ST' && to !== undefined && DEFENDERS.includes(to)) || (to === 'ST' && DEFENDERS.includes(from))
}

describe('who goes where', () => {
  it('lets a player keep their position, even when another target is nearer', () => {
    const players = deepFreeze([{ position: { position: 'DC', indexFromLeft: 0 } as const, measuredFrom: { x: 50, y: 80 } }])
    const targets: Target[] = deepFreeze([
      { position: { position: 'ST', indexFromLeft: 0 }, coordinates: { x: 50, y: 81 } },
      { position: { position: 'DC', indexFromLeft: 0 }, coordinates: { x: 50, y: 27 } },
    ])

    expect(assignPositions(players, targets)).toEqual([1])
  })

  it('lets the best fit decide who keeps a position that too many players have', () => {
    const players: AssignablePlayer[] = [31, 50, 70].map((x, indexFromLeft) => ({
      position: { position: 'DC', indexFromLeft },
      measuredFrom: { x, y: 27 },
    }))
    const targets: Target[] = [
      { position: { position: 'DC', indexFromLeft: 0 }, coordinates: { x: 37, y: 27 } },
      { position: { position: 'DC', indexFromLeft: 1 }, coordinates: { x: 63, y: 27 } },
      { position: { position: 'DM', indexFromLeft: 0 }, coordinates: { x: 50, y: 44 } },
    ]

    expect(assignPositions(players, targets)).toEqual([0, 2, 1])
  })

  it('gives players on the pitch the positions left, by best fit', () => {
    const players: AssignablePlayer[] = [
      { position: null, measuredFrom: { x: 80, y: 30 } },
      { position: { position: 'ML', indexFromLeft: 0 }, measuredFrom: { x: 17, y: 62 } },
    ]
    const targets: Target[] = [
      { position: { position: 'DL', indexFromLeft: 0 }, coordinates: { x: 17, y: 31 } },
      { position: { position: 'DR', indexFromLeft: 0 }, coordinates: { x: 83, y: 31 } },
    ]

    expect(assignPositions(players, targets)).toEqual([1, 0])
  })

  it('looks only at distance when the targets have no positions', () => {
    const players: AssignablePlayer[] = [
      { position: { position: 'DC', indexFromLeft: 0 }, measuredFrom: { x: 50, y: 27 } },
      { position: { position: 'ST', indexFromLeft: 0 }, measuredFrom: { x: 50, y: 81 } },
    ]
    const targets: Target[] = [
      { position: null, coordinates: { x: 50, y: 90 } },
      { position: null, coordinates: { x: 50, y: 10 } },
    ]

    expect(assignPositions(players, targets)).toEqual([1, 0])
  })

  it('fills the positions left from the bench, in bench order and formation order', () => {
    const targets = formationTargets('4-4-2', 'normal', 'inPossession')
    const players: AssignablePlayer[] = [
      benchPlayer,
      { position: null, measuredFrom: { x: 17, y: 31 } },
      ...Array.from({ length: 7 }, () => benchPlayer),
      { position: null, measuredFrom: { x: 37, y: 81 } },
    ]

    expect(assignPositions(players, targets)).toEqual([1, 0, 2, 3, 4, 5, 6, 7, 9, 8])
  })

  it('leaves out players when there are no targets for them', () => {
    const players: AssignablePlayer[] = [benchPlayer, { position: null, measuredFrom: { x: 50, y: 50 } }, benchPlayer]
    const targets: Target[] = [{ position: null, coordinates: { x: 50, y: 50 } }]

    expect(assignPositions(players, targets)).toEqual([null, 0, null])
  })

  describe.each([
    ['normal', 'inPossession'],
    ['fm', 'inPossession'],
    ['fm', 'outOfPossession'],
  ] as const)('in every formation change of %s mode, %s', (mode, phase) => {
    it('keeps as many players in their position as it can', () => {
      for (const { fromId, toId } of everyChange(mode)) {
        const numWhoKept = changeFormation(fromId, toId, mode, phase).filter(({ from, to }) => from === to).length

        expect(numWhoKept, `${fromId} to ${toId}`).toBe(countMostWhoCanKeep(fromId, toId, mode))
      }
    })

    it('rarely turns a striker into a defender, or a defender into a striker', () => {
      const mostChanges = mode === 'normal' ? 16 : 90

      const changes = everyChange(mode).filter(({ fromId, toId }) =>
        changeFormation(fromId, toId, mode, phase).some(({ from, to }) => swapsDefenderAndStriker(from, to)),
      )

      expect(changes.length).toBeLessThanOrEqual(mostChanges)
    })

    it('moves nobody when the same formation is chosen again', () => {
      for (const { id } of getFormationsForMode(mode)) {
        const targetIndexes = changeFormation(id, id, mode, phase).map(({ targetIndex }) => targetIndex)

        expect(targetIndexes, id).toEqual(targetIndexes.map((_, playerIndex) => playerIndex))
      }
    })
  })
})
