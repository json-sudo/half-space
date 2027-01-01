import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from './pitchMeasurements'

type Target = { targetIndex: number; coordinates: PitchCoordinates }

type Match = { total: number; targetIndexes: (number | null)[] }

function squaredDistance(first: PitchCoordinates, second: PitchCoordinates): number {
  return ((first.x - second.x) * PITCH_WIDTH) ** 2 + ((first.y - second.y) * PITCH_LENGTH) ** 2
}

export function findBestFit(players: readonly PitchCoordinates[], targetCoordinates: readonly PitchCoordinates[]): (number | null)[] {
  const knownMatches = new Map<string, Match>()

  function findBestFrom(playerIndex: number, freeTargets: readonly Target[]): Match {
    const player = players[playerIndex]
    if (!player) return { total: 0, targetIndexes: [] }

    const key = `${playerIndex}:${freeTargets.map(({ targetIndex }) => targetIndex).join()}`
    const knownMatch = knownMatches.get(key)
    if (knownMatch) return knownMatch

    const matchesWithTarget = freeTargets.map((target): Match => {
      const rest = findBestFrom(
        playerIndex + 1,
        freeTargets.filter((freeTarget) => freeTarget !== target),
      )

      return { total: squaredDistance(player, target.coordinates) + rest.total, targetIndexes: [target.targetIndex, ...rest.targetIndexes] }
    })

    const canLeavePlayerOut = players.length - playerIndex > freeTargets.length
    const rest = canLeavePlayerOut ? findBestFrom(playerIndex + 1, freeTargets) : null
    const matches = rest ? [...matchesWithTarget, { total: rest.total, targetIndexes: [null, ...rest.targetIndexes] }] : matchesWithTarget

    const bestMatch = matches.reduce((best, match) => (match.total < best.total ? match : best))
    knownMatches.set(key, bestMatch)

    return bestMatch
  }

  const allTargets = targetCoordinates.map((coordinates, targetIndex) => ({ targetIndex, coordinates }))

  return findBestFrom(0, allTargets).targetIndexes
}
