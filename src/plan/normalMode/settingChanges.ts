import type { NormalModePlan, NumberOfSubs } from './normalModePlan'
import { preventOverlaps } from './overlapPrevention'
import { getGoalkeeperCoordinates } from './teamCoordinates'
import { getSide, listPlayerIds, sendToBench, standAt, updateTeams } from './teamUpdates'

export function setGoalkeepers(plan: NormalModePlan, { hasGoalkeepers }: { hasGoalkeepers: boolean }): NormalModePlan {
  // Switching on what is already on must not put a goalkeeper the user moved back in goal
  if (plan.hasGoalkeepers === hasGoalkeepers) return plan

  const withGoalkeepers = updateTeams(plan, (team, teamId) => {
    if (!hasGoalkeepers) return { ...team, goalkeeper: sendToBench(team.goalkeeper) }
    if (!team.formationId) return team

    return { ...team, goalkeeper: standAt(team.goalkeeper, getGoalkeeperCoordinates(getSide(plan, teamId))) }
  })

  return preventOverlaps({ ...withGoalkeepers, hasGoalkeepers }, [plan.myTeam.goalkeeper.id, plan.opponent.goalkeeper.id])
}

export function setNumberOfSubs(plan: NormalModePlan, { numberOfSubs }: { numberOfSubs: NumberOfSubs }): NormalModePlan {
  const shownSubs = plan.myTeam.subs.slice(plan.numberOfSubs, numberOfSubs)

  return preventOverlaps(
    { ...plan, numberOfSubs },
    shownSubs.map(({ id }) => id),
  )
}

export function setSubGoalkeeper(plan: NormalModePlan, { hasSubGoalkeeper }: { hasSubGoalkeeper: boolean }): NormalModePlan {
  return { ...plan, hasSubGoalkeeper }
}

export function setOpponent(plan: NormalModePlan, { isOpponentOn }: { isOpponentOn: boolean }): NormalModePlan {
  if (plan.isOpponentOn === isOpponentOn) return plan

  return preventOverlaps({ ...plan, isOpponentOn }, listPlayerIds(plan.opponent))
}
