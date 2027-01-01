import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { moveToOtherEnd } from '../pitchMeasurements'
import type { NormalModeChange } from './normalModeChange'
import { sortInVisitingOrder } from '../sortInVisitingOrder'
import type { TeamId } from '../teamId'
import { findZone, type Zone } from '../zones'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'

export type PlayerOnPitch = NormalModePlayer & { coordinates: PitchCoordinates }

export function isOnPitch(player: NormalModePlayer): player is PlayerOnPitch {
  return player.coordinates !== null
}

export function listSwitchedOnPlayers(team: NormalModeTeam, { hasGoalkeepers, numberOfSubs }: NormalModePlan): NormalModePlayer[] {
  const starters = hasGoalkeepers ? [team.goalkeeper, ...team.starters] : team.starters

  return [...starters, ...team.subs.slice(0, numberOfSubs)]
}

export function getPlayersOnPitch(plan: NormalModePlan): Record<TeamId, PlayerOnPitch[]> {
  return {
    myTeam: listSwitchedOnPlayers(plan.myTeam, plan).filter(isOnPitch),
    opponent: plan.isOpponentOn ? listSwitchedOnPlayers(plan.opponent, plan).filter(isOnPitch) : [],
  }
}

export function listVisitingOrder(plan: NormalModePlan): string[] {
  const { myTeam, opponent } = getPlayersOnPitch(plan)

  return [...sortInVisitingOrder(myTeam), ...sortInVisitingOrder(opponent)].map(({ id }) => id)
}

export function findZoneInPlan({ attackingTeam }: NormalModePlan, coordinates: PitchCoordinates): Zone {
  return findZone(attackingTeam === 'myTeam' ? coordinates : moveToOtherEnd(coordinates))
}

function hasAnyFormation({ myTeam, opponent }: NormalModePlan): boolean {
  return myTeam.formationId !== null || opponent.formationId !== null
}

function isAnyoneOnPitch(plan: NormalModePlan): boolean {
  const { myTeam, opponent } = getPlayersOnPitch(plan)

  return myTeam.length + opponent.length > 0
}

export function canReset(plan: NormalModePlan): boolean {
  return hasAnyFormation(plan) && isAnyoneOnPitch(plan)
}

export function isEmptyPlan(plan: NormalModePlan): boolean {
  return !hasAnyFormation(plan) && !isAnyoneOnPitch(plan)
}

export function areBothTeamsOnPitch(plan: NormalModePlan): boolean {
  const { myTeam, opponent } = getPlayersOnPitch(plan)

  return myTeam.length > 0 && opponent.length > 0
}

export function countStartersNeededToSwitch(plan: NormalModePlan): Record<TeamId, number> {
  const isNeeded = areBothTeamsOnPitch(plan)
  const countNeeded = ({ starters }: NormalModeTeam) => (isNeeded ? starters.filter((starter) => !isOnPitch(starter)).length : 0)

  return { myTeam: countNeeded(plan.myTeam), opponent: countNeeded(plan.opponent) }
}

export function isSwap(plan: NormalModePlan): boolean {
  const needed = countStartersNeededToSwitch(plan)

  return areBothTeamsOnPitch(plan) && needed.myTeam + needed.opponent === 0
}

function sendsMySubsToBench(plan: NormalModePlan, change: NormalModeChange): boolean {
  switch (change.type) {
    case 'chooseFormation':
      return change.teamId === 'myTeam'
    case 'reset':
      return canReset(plan)
    case 'switchAttackingTeam':
      return isSwap(plan)
    default:
      return false
  }
}

export function countSubsSentToBench(plan: NormalModePlan, change: NormalModeChange): number {
  if (!sendsMySubsToBench(plan, change)) return 0

  return plan.myTeam.subs.slice(0, plan.numberOfSubs).filter(isOnPitch).length
}
