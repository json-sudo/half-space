import type { PlayerPosition } from '../formations/playerPositions'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { findBestFit } from './bestFit'

export type AssignablePlayer = { position: PlayerPosition | null; measuredFrom: PitchCoordinates | null }

export type Target = { position: PlayerPosition | null; coordinates: PitchCoordinates }

type PlayerOnPitch = { playerIndex: number; position: PlayerPosition | null; measuredFrom: PitchCoordinates }

type NumberedTarget = Target & { targetIndex: number }

type Assignment = { playerIndex: number; targetIndex: number }

function assignByBestFit(players: readonly PlayerOnPitch[], targets: readonly NumberedTarget[]): Assignment[] {
  const bestFit = findBestFit(
    players.map(({ measuredFrom }) => measuredFrom),
    targets.map(({ coordinates }) => coordinates),
  )

  return players.flatMap(({ playerIndex }, fitIndex) =>
    targets.filter((_, targetNumber) => targetNumber === bestFit[fitIndex]).map(({ targetIndex }) => ({ playerIndex, targetIndex })),
  )
}

function keepPositions(players: readonly PlayerOnPitch[], targets: readonly NumberedTarget[]): Assignment[] {
  const positionIds = new Set(targets.flatMap(({ position }) => (position ? [position.position] : [])))

  return [...positionIds].flatMap((positionId) =>
    assignByBestFit(
      players.filter(({ position }) => position?.position === positionId),
      targets.filter(({ position }) => position?.position === positionId),
    ),
  )
}

function findFreeTargets(targets: readonly NumberedTarget[], assignments: readonly Assignment[]): NumberedTarget[] {
  return targets.filter(({ targetIndex }) => !assignments.some((assignment) => assignment.targetIndex === targetIndex))
}

function fillInOrder(playerIndexes: readonly number[], targets: readonly NumberedTarget[]): Assignment[] {
  return playerIndexes.flatMap((playerIndex, benchNumber) =>
    targets.slice(benchNumber, benchNumber + 1).map(({ targetIndex }) => ({ playerIndex, targetIndex })),
  )
}

export function assignPositions(players: readonly AssignablePlayer[], targets: readonly Target[]): (number | null)[] {
  const numberedTargets = targets.map((target, targetIndex) => ({ ...target, targetIndex }))
  const playersOnPitch = players.flatMap(({ position, measuredFrom }, playerIndex) => (measuredFrom ? [{ playerIndex, position, measuredFrom }] : []))
  const benchPlayerIndexes = players.flatMap(({ measuredFrom }, playerIndex) => (measuredFrom ? [] : [playerIndex]))

  const kept = keepPositions(playersOnPitch, numberedTargets)
  const playersToMove = playersOnPitch.filter(({ playerIndex }) => !kept.some((assignment) => assignment.playerIndex === playerIndex))
  const moved = assignByBestFit(playersToMove, findFreeTargets(numberedTargets, kept))
  const fromBench = fillInOrder(benchPlayerIndexes, findFreeTargets(numberedTargets, [...kept, ...moved]))

  const assignments = [...kept, ...moved, ...fromBench]

  return players.map((_, playerIndex) => assignments.find((assignment) => assignment.playerIndex === playerIndex)?.targetIndex ?? null)
}
