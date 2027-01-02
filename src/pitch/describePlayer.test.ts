import { describe, expect, it } from 'vitest'
import { BALL_ID } from './Ball'
import { describeBall, describeDrop, describePickUp, describePitch, describePlayer, describeZone, getPositionTitle } from './describePlayer'
import type { PitchPlayer } from './Player'

const winger: PitchPlayer = {
  id: 'winger',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'RW',
  name: null,
  spokenPosition: 'right winger',
  coordinates: { x: 85, y: 81 },
  zone: { strip: 'right', third: 'final' },
}
const unplaced = { ...winger, label: '', spokenPosition: null }
const sub = { ...winger, label: 'S1', spokenPosition: null }

describe('what screen readers call a player', () => {
  it.each([
    { kind: 'an unnamed player', player: winger, heard: 'Right winger, RW, my team, right, final third' },
    { kind: 'a named player', player: { ...winger, name: 'Saka' }, heard: 'Saka, right winger, my team, right, final third' },
    { kind: 'a name with no capital', player: { ...winger, name: 'de Bruyne' }, heard: 'de Bruyne, right winger, my team, right, final third' },
    { kind: 'an opponent', player: { ...winger, team: 'opponent' as const }, heard: 'Right winger, RW, opponent, right, final third' },
    { kind: 'a player with neither a name nor a position', player: unplaced, heard: 'Player, my team, right, final third' },
    { kind: 'a named player with no position', player: { ...unplaced, name: 'Saka' }, heard: 'Saka, my team, right, final third' },
    { kind: 'a sub with no position', player: sub, heard: 'S1, my team, right, final third' },
    { kind: 'a sub with a position', player: { ...winger, label: 'S1' }, heard: 'Right winger, S1, my team, right, final third' },
    {
      kind: 'a player in a half-space',
      player: { ...winger, zone: { strip: 'leftHalfSpace' as const, third: 'defensive' as const } },
      heard: 'Right winger, RW, my team, left half-space, defensive third',
    },
  ])('reads $kind as "$heard"', ({ player, heard }) => {
    expect(describePlayer(player)).toBe(heard)
  })

  it('reads the ball with its zone', () => {
    expect(describeBall({ strip: 'centre', third: 'middle' })).toBe('Ball, centre, middle third')
  })

  it.each([
    { attackingTeam: 'myTeam' as const, heard: 'Pitch, my team attacking' },
    { attackingTeam: 'opponent' as const, heard: 'Pitch, opponent attacking' },
  ])('reads the pitch as "$heard"', ({ attackingTeam, heard }) => {
    expect(describePitch(attackingTeam)).toBe(heard)
  })
})

describe('the position shown for a player', () => {
  it.each([
    { kind: 'a position', player: winger, title: 'Right winger' },
    { kind: 'a sub', player: sub, title: 'S1' },
    { kind: 'no position', player: unplaced, title: 'Player' },
  ])('is "$title" for $kind', ({ player, title }) => {
    expect(getPositionTitle(player)).toBe(title)
  })
})

describe('what screen readers hear about a move', () => {
  const zone = { strip: 'right', third: 'final' } as const

  it.each([
    { kind: 'a named player', subject: { ...winger, name: 'Saka' }, pickedUp: 'Moving Saka', dropped: 'Saka moved' },
    { kind: 'a name with no capital', subject: { ...winger, name: 'de Bruyne' }, pickedUp: 'Moving de Bruyne', dropped: 'de Bruyne moved' },
    { kind: 'an unnamed player', subject: winger, pickedUp: 'Moving right winger', dropped: 'Right winger moved' },
    { kind: 'a player with neither a name nor a position', subject: unplaced, pickedUp: 'Moving player', dropped: 'Player moved' },
    { kind: 'a sub with no position', subject: sub, pickedUp: 'Moving S1', dropped: 'S1 moved' },
    { kind: 'the ball', subject: BALL_ID as typeof BALL_ID, pickedUp: 'Moving ball', dropped: 'Ball moved' },
  ])('calls $kind "$pickedUp", then "$dropped"', ({ subject, pickedUp, dropped }) => {
    expect(describePickUp(subject)).toBe(pickedUp)
    expect(describeDrop(subject, zone)).toBe(`${dropped}, right, final third`)
  })

  it('reads a zone by itself', () => {
    expect(describeZone({ strip: 'leftHalfSpace', third: 'defensive' })).toBe('left half-space, defensive third')
  })
})
