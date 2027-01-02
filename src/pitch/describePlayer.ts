import type { TeamId } from '../plan/teamId'
import type { Strip, Third, Zone } from '../plan/zones'
import type { PitchPlayer } from './Player'

const TEAM_NAMES: Record<TeamId, string> = { myTeam: 'my team', opponent: 'opponent' }

const STRIP_NAMES: Record<Strip, string> = {
  left: 'left',
  leftHalfSpace: 'left half-space',
  centre: 'centre',
  rightHalfSpace: 'right half-space',
  right: 'right',
}

const THIRD_NAMES: Record<Third, string> = { defensive: 'defensive third', middle: 'middle third', final: 'final third' }

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function listZoneNames({ strip, third }: Zone): string[] {
  return [STRIP_NAMES[strip], THIRD_NAMES[third]]
}

export function getTeamTitle(team: TeamId): string {
  return capitalise(TEAM_NAMES[team])
}

export function getPositionTitle({ spokenPosition, label }: PitchPlayer): string {
  return spokenPosition ? capitalise(spokenPosition) : label || 'Player'
}

export function describePlayer(player: PitchPlayer): string {
  const { name, spokenPosition, label, team, zone } = player
  const who = name ? [name, spokenPosition] : [getPositionTitle(player), spokenPosition && label]

  return [...who, TEAM_NAMES[team], ...listZoneNames(zone)].filter(Boolean).join(', ')
}

export function describeBall(zone: Zone): string {
  return ['Ball', ...listZoneNames(zone)].join(', ')
}

export function describePitch(attackingTeam: TeamId): string {
  return `Pitch, ${TEAM_NAMES[attackingTeam]} attacking`
}
