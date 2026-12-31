import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { NormalModePlan } from './normalModePlan'
import { getPlayersOnPitch, type PlayerOnPitch } from './normalModePlanQueries'
import { fitsOnPitch, getClearance, isTooClose, listClearYs } from './overlapGeometry'
import { getGoalkeeperCoordinates } from './teamCoordinates'
import { getOtherTeamId, getSide, updatePlayer } from './teamUpdates'

type Move = { playerId: string; coordinates: PitchCoordinates }

type Context = { movedByAppIds: ReadonlySet<string>; idsInGoal: ReadonlySet<string> }

function listIdsInGoal(plan: NormalModePlan): Set<string> {
  const teamIds = ['myTeam', 'opponent'] as const

  return new Set(
    teamIds.flatMap((teamId) => {
      const { id, coordinates, isMovedByUser } = plan[teamId].goalkeeper
      const goal = getGoalkeeperCoordinates(getSide(plan, teamId)).coordinates
      const isInGoal = !isMovedByUser && coordinates?.x === goal.x && coordinates.y === goal.y

      return isInGoal ? [id] : []
    }),
  )
}

function moveAlong({ id, coordinates }: PlayerOnPitch, y: number): Move {
  return { playerId: id, coordinates: { x: coordinates.x, y } }
}

function moveDownClearOf(attackers: readonly PlayerOnPitch[], defender: PlayerOnPitch): Move[] {
  return attackers.map((attacker) => moveAlong(attacker, defender.coordinates.y - getClearance(defender.coordinates, attacker.coordinates)))
}

function findMovesFor(defender: PlayerOnPitch, attackers: readonly PlayerOnPitch[], { movedByAppIds, idsInGoal }: Context): Move[] {
  const tooClose = attackers.filter(
    (attacker) => isTooClose(defender.coordinates, attacker.coordinates) && (movedByAppIds.has(defender.id) || movedByAppIds.has(attacker.id)),
  )
  if (tooClose.length === 0) return []
  if (idsInGoal.has(defender.id)) return moveDownClearOf(tooClose, defender)

  const clearYs = listClearYs(
    defender.coordinates,
    attackers.map(({ coordinates }) => coordinates),
  )
  const isAgainstGoalkeeper = tooClose.some(({ id }) => idsInGoal.has(id))
  const allowedYs = isAgainstGoalkeeper ? clearYs.filter((y) => y > defender.coordinates.y) : clearYs
  const nearest = allowedYs.slice(0, 1).filter(fitsOnPitch)
  if (nearest.length > 0) return nearest.map((y) => moveAlong(defender, y))

  const attackerMoves = moveDownClearOf(tooClose, defender)
  const canAttackersMove = attackerMoves.every(({ playerId, coordinates }) => !idsInGoal.has(playerId) && fitsOnPitch(coordinates.y))
  if (canAttackersMove) return attackerMoves

  return clearYs
    .filter(fitsOnPitch)
    .slice(0, 1)
    .map((y) => moveAlong(defender, y))
}

function findNextMoves(plan: NormalModePlan, context: Context): Move[] {
  const onPitch = getPlayersOnPitch(plan)
  const attackers = onPitch[plan.attackingTeam]

  for (const defender of onPitch[getOtherTeamId(plan.attackingTeam)]) {
    const moves = findMovesFor(defender, attackers, context)
    if (moves.length > 0) return moves
  }

  return []
}

export function preventOverlaps(plan: NormalModePlan, movedByAppIds: readonly string[]): NormalModePlan {
  const moves = findNextMoves(plan, { movedByAppIds: new Set(movedByAppIds), idsInGoal: listIdsInGoal(plan) })
  if (moves.length === 0) return plan

  const movedPlan = moves.reduce(
    (moving, { playerId, coordinates }) => updatePlayer(moving, playerId, (player) => ({ ...player, coordinates })),
    plan,
  )

  return preventOverlaps(movedPlan, [...movedByAppIds, ...moves.map(({ playerId }) => playerId)])
}
