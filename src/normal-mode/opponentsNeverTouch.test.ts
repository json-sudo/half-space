import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../formations/formationsForMode'
import type { PitchPlayer } from '../pitch/Player'
import { OPPONENT_CORNER_SHARE, PLAYER_SHARE_OF_PITCH_WIDTH } from '../pitch/shapeSizes'
import { chooseFormation } from '../plan/normalMode/formationChanges'
import { newPlan } from '../plan/normalMode/testHelpers'
import { getMetresBetween, PITCH_WIDTH } from '../plan/pitchMeasurements'
import { listPitchPlayers } from './listPitchPlayers'

const formationIds = getFormationsForMode('normal').map(({ id }) => id)

const matchups = (['myTeam', 'opponent'] as const).flatMap((attackingTeam) =>
  formationIds.flatMap((myFormationId) =>
    formationIds.map((opponentFormationId) => {
      const emptyPlan = newPlan({ attackingTeam, hasGoalkeepers: true })
      const withMyTeam = chooseFormation(emptyPlan, { teamId: 'myTeam', formationId: myFormationId })
      const plan = chooseFormation(withMyTeam, { teamId: 'opponent', formationId: opponentFormationId })

      return {
        name: `${myFormationId} against ${opponentFormationId} with ${attackingTeam} attacking`,
        players: listPitchPlayers(plan),
      }
    }),
  ),
)

function getGap(circle: PitchPlayer, square: PitchPlayer, size: number): number {
  const { across, along } = getMetresBetween(circle.coordinates, square.coordinates)
  const cornerRadius = OPPONENT_CORNER_SHARE * size
  const toCornerCentre = size / 2 - cornerRadius
  const toSquare = Math.hypot(Math.max(0, Math.abs(across) - toCornerCentre), Math.max(0, Math.abs(along) - toCornerCentre))

  return toSquare - cornerRadius - size / 2
}

describe.each(Object.entries(PLAYER_SHARE_OF_PITCH_WIDTH))('opponents on %s', (_, share) => {
  it('never touch in any of the 648 matchups', () => {
    const size = share * PITCH_WIDTH

    expect(matchups).toHaveLength(648)
    for (const { name, players } of matchups) {
      const mine = players.filter(({ team }) => team === 'myTeam')
      const theirs = players.filter(({ team }) => team === 'opponent')
      const smallestGap = Math.min(...mine.flatMap((circle) => theirs.map((square) => getGap(circle, square, size))))

      expect(smallestGap, name).toBeGreaterThan(0)
    }
  })
})
