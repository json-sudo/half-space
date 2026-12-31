import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { NormalModeChange } from './normalModeChange'
import type { TeamId } from '../teamId'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'

export type PlayerOnPitch = NormalModePlayer & { coordinates: PitchCoordinates }

export function isOnPitch(player: NormalModePlayer): player is PlayerOnPitch {
  return player.coordinates !== null
}

function getTeamPlayersOnPitch(team: NormalModeTeam, { hasGoalkeepers, numberOfSubs }: NormalModePlan): PlayerOnPitch[] {
  const starters = hasGoalkeepers ? [team.goalkeeper, ...team.starters] : team.starters

  return [...starters, ...team.subs.slice(0, numberOfSubs)].filter(isOnPitch)
}

export function getPlayersOnPitch(plan: NormalModePlan): Record<TeamId, PlayerOnPitch[]> {
  return {
    myTeam: getTeamPlayersOnPitch(plan.myTeam, plan),
    opponent: plan.isOpponentOn ? getTeamPlayersOnPitch(plan.opponent, plan) : [],
  }
}

export function canReset(plan: NormalModePlan): boolean {
  const { myTeam, opponent } = getPlayersOnPitch(plan)
  const hasFormation = plan.myTeam.formationId !== null || plan.opponent.formationId !== null

  return hasFormation && myTeam.length + opponent.length > 0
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
