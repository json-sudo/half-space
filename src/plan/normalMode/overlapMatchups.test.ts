import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { chooseFormation } from './formationChanges'
import type { TeamId } from '../teamId'
import type { NormalModePlan } from './normalModePlan'
import { getPlayersOnPitch } from './normalModePlanQueries'
import { getGoalkeeperCoordinates, getOutfieldCoordinates } from './teamCoordinates'
import { newPlan } from './testHelpers'

const PLAYER_WIDTH = 0.056 * 68

const formationIds = getFormationsForMode('normal').map(({ id }) => id)

function distanceBetween(first: PitchCoordinates, second: PitchCoordinates): number {
  return Math.hypot(((first.x - second.x) * 68) / 100, ((first.y - second.y) * 105) / 100)
}

function loadMatchup(attackingTeam: TeamId, myFormationId: string, opponentFormationId: string): NormalModePlan {
  const emptyPlan = newPlan({ attackingTeam, hasGoalkeepers: true })
  const withMyTeam = chooseFormation(emptyPlan, { teamId: 'myTeam', formationId: myFormationId })

  return chooseFormation(withMyTeam, { teamId: 'opponent', formationId: opponentFormationId })
}

function listMovedPlayers(plan: NormalModePlan) {
  return (['myTeam', 'opponent'] as const).flatMap((teamId) => {
    const { formationId, goalkeeper, starters } = plan[teamId]
    const side = { isDefending: teamId !== plan.attackingTeam }
    const starting = [getGoalkeeperCoordinates(side), ...getOutfieldCoordinates(formationId ?? '', side)]

    return [goalkeeper, ...starters].flatMap(({ id, position, coordinates }) => {
      const own = starting.find((start) => start.position.position === position?.position && start.position.indexFromLeft === position.indexFromLeft)
      const hasMoved = own && coordinates && (own.coordinates.x !== coordinates.x || own.coordinates.y !== coordinates.y)

      return hasMoved ? [{ id, teamId, coordinates, start: own.coordinates }] : []
    })
  })
}

describe.each(['myTeam', 'opponent'] as const)('every matchup with %s attacking', (attackingTeam) => {
  const matchups = formationIds.flatMap((myFormationId) =>
    formationIds.map((opponentFormationId) => ({
      name: `${myFormationId} against ${opponentFormationId}`,
      plan: loadMatchup(attackingTeam, myFormationId, opponentFormationId),
    })),
  )

  it('has no opponents overlapping', () => {
    for (const { name, plan } of matchups) {
      const { myTeam, opponent } = getPlayersOnPitch(plan)
      const closest = Math.min(...myTeam.flatMap((mine) => opponent.map((theirs) => distanceBetween(mine.coordinates, theirs.coordinates))))

      expect(closest, name).toBeGreaterThan(1.25 * PLAYER_WIDTH - 1e-6)
    }
  })

  it('pushes nobody into a teammate', () => {
    for (const { name, plan } of matchups) {
      const onPitch = getPlayersOnPitch(plan)

      for (const { id, teamId, coordinates } of listMovedPlayers(plan)) {
        const teammates = onPitch[teamId].filter((teammate) => teammate.id !== id)
        const closest = Math.min(...teammates.map((teammate) => distanceBetween(coordinates, teammate.coordinates)))

        expect(closest, name).toBeGreaterThan(PLAYER_WIDTH)
      }
    }
  })

  it('moves players straight up or down, and no more than 4.6% of the pitch length', () => {
    for (const { name, plan } of matchups) {
      for (const { coordinates, start } of listMovedPlayers(plan)) {
        expect(coordinates.x, name).toBe(start.x)
        expect(Math.abs(coordinates.y - start.y), name).toBeLessThanOrEqual(4.6)
      }
    }
  })

  it('changes 218 of the 324', () => {
    expect(matchups).toHaveLength(324)
    expect(matchups.filter(({ plan }) => listMovedPlayers(plan).length > 0)).toHaveLength(218)
  })
})
