import type { ComponentProps } from 'react'
import { ModeLayout } from '../layout/ModeLayout'
import type { Move, PitchMoves } from '../pitch/moveReducer'
import { Pitch } from '../pitch/Pitch'
import { readVisibleBottom } from './keepAbovePanel'
import { PlayerPanel } from './PlayerPanel'
import { useEscapeKey } from './useEscapeKey'
import { useMoveButton } from './useMoveButton'
import { usePlayerSelection } from './usePlayerSelection'

type Props = Pick<ComponentProps<typeof Pitch>, 'players' | 'ball' | 'attackingTeam' | 'visitingOrder'> &
  Pick<ComponentProps<typeof ModeLayout>, 'left' | 'right' | 'panelSide'> & {
    onNamePlayer: (playerId: string, typedName: string) => void
    move?: Move | null
    moves?: PitchMoves
    lastMovedId?: string | null
    onSelectPlayer?: (id: string | null) => void
  }

export function PitchWithPanel({
  players,
  ball,
  attackingTeam,
  visitingOrder,
  left,
  right,
  panelSide,
  onNamePlayer,
  move = null,
  moves,
  lastMovedId = null,
  onSelectPlayer,
}: Props) {
  const selection = usePlayerSelection({ players, ball })
  const { selectedId, pitchRef, panelRef, moveButtonRef } = selection
  const moveButton = useMoveButton({ move, moves, selectedId, pitchRef, panelRef, moveButtonRef })

  function cancelMoveButtonMove() {
    if (moveButton.isInUse) moves?.cancel()
  }

  useEscapeKey(moveButton.isInUse ? moveButton.cancel : selection.closePanel, { isOn: selectedId !== null })

  const panel = selection.subject && (
    <PlayerPanel
      subject={selection.subject}
      panelRef={selection.panelRef}
      closeButtonRef={selection.closeButtonRef}
      close={() => {
        cancelMoveButtonMove()
        selection.closePanel()
      }}
      onRemovedWithFocus={selection.takeBackLostFocus}
      nameField={{
        inputRef: selection.nameBoxRef,
        save: (typedName) => {
          if (selection.selectedId !== null) onNamePlayer(selection.selectedId, typedName)
        },
        returnToPlayer: selection.returnToPlayer,
        onGrow: selection.keepSelectedAbovePanel,
      }}
      moveButton={moves ? { ref: moveButtonRef, press: moveButton.start } : null}
      moveControls={
        moveButton.isInUse
          ? { upButtonRef: moveButton.upButtonRef, onStep: moveButton.moveBy, onDone: moveButton.finish, onCancel: moveButton.cancel }
          : null
      }
    />
  )

  return (
    <ModeLayout left={left} right={right} panel={panel} panelSide={panelSide}>
      <Pitch
        ref={selection.pitchRef}
        players={players}
        ball={ball}
        attackingTeam={attackingTeam}
        visitingOrder={visitingOrder}
        selectedId={selection.selectedId}
        move={move}
        moves={moves && { ...moves, moveBy: moveButton.moveBy }}
        onEscapeMoveButton={moveButton.focusMoveButton}
        readVisibleBottom={() => readVisibleBottom(selection.panelRef.current)}
        lastMovedId={lastMovedId}
        onSelect={(id) => {
          selection.select(id)
          onSelectPlayer?.(id)
        }}
        onOpen={(id) => {
          if (id !== move?.id) cancelMoveButtonMove()
          selection.openPanel(id)
          onSelectPlayer?.(id)
        }}
        onVisit={selection.keepVisitedAbovePanel}
      />
    </ModeLayout>
  )
}
