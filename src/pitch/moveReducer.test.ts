import { describe, expect, it } from 'vitest'
import { BALL_ID } from './Ball'
import { moveReducer, type MoveAction, type MoveState, NOTHING_MOVING } from './moveReducer'

const from = { x: 50, y: 50 }
const way = 'drag'
const startSaka = { type: 'start', id: 'saka', way, from } as const
const startRice = { type: 'start', id: 'rice', way, from: { x: 20, y: 20 } } as const
const startBall = { type: 'start', id: BALL_ID, way, from } as const
const finish = { type: 'finish' } as const
const cancel = { type: 'cancel' } as const

function moveTo(x: number, y: number): MoveAction {
  return { type: 'moveTo', coordinates: { x, y } }
}

function select(id: string | null): MoveAction {
  return { type: 'select', id }
}

function apply(...actions: readonly MoveAction[]): MoveState {
  return actions.reduce(moveReducer, NOTHING_MOVING)
}

describe('a move', () => {
  it('holds who is moving, how, where from and where to', () => {
    expect(apply(startSaka).move).toEqual({ id: 'saka', way, from, to: from })
    expect(apply(startSaka, moveTo(60, 70), moveTo(61, 72)).move).toEqual({ id: 'saka', way, from, to: { x: 61, y: 72 } })
  })

  it.each([
    { past: 'the left and bottom lines', x: -4, y: -1, stopped: { x: 0, y: 0 } },
    { past: 'the right and top lines', x: 120, y: 101, stopped: { x: 100, y: 100 } },
  ])('stops at $past', ({ x, y, stopped }) => {
    expect(apply(startSaka, moveTo(x, y)).move?.to).toEqual(stopped)
  })

  it('cannot start while another is under way', () => {
    const moving = apply(startSaka, moveTo(60, 70))

    expect(moveReducer(moving, startRice)).toBe(moving)
  })

  it.each([moveTo(60, 70), finish, cancel])('ignores $type when nothing is moving', (action) => {
    expect(moveReducer(NOTHING_MOVING, action)).toBe(NOTHING_MOVING)
  })

  it.each([finish, cancel])('is over on $type', (action) => {
    expect(apply(startSaka, moveTo(60, 70), action).move).toBeNull()
  })

  it('refuses an action it does not know', () => {
    const action: MoveAction = JSON.parse('{ "type": "jump" }')

    expect(() => moveReducer(NOTHING_MOVING, action)).toThrow(RangeError)
  })
})

describe('the player a move leaves on top', () => {
  it('is the one just moved', () => {
    expect(apply(startSaka, finish, startRice, finish).lastMovedId).toBe('rice')
  })

  it('is not changed by a cancelled move', () => {
    expect(apply(startSaka, finish, startRice, cancel).lastMovedId).toBe('saka')
  })

  it('is not changed by moving the ball', () => {
    expect(apply(startSaka, finish, startBall, finish).lastMovedId).toBe('saka')
  })

  it.each([
    { selected: 'the same player', id: 'saka' },
    { selected: 'the ball', id: BALL_ID },
    { selected: 'nobody', id: null },
  ])('stays there when $selected is selected', ({ id }) => {
    const moved = apply(startSaka, finish)

    expect(moveReducer(moved, select(id))).toBe(moved)
  })

  it('is forgotten when another player is selected', () => {
    expect(apply(startSaka, finish, select('rice')).lastMovedId).toBeNull()
  })
})
