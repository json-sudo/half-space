import type { ComponentProps } from 'react'
import { ModeLayout } from '../layout/ModeLayout'
import { Pitch } from '../pitch/Pitch'
import { PlayerPanel } from './PlayerPanel'
import { usePlayerSelection } from './usePlayerSelection'

type Props = Pick<ComponentProps<typeof Pitch>, 'players' | 'ball' | 'attackingTeam' | 'visitingOrder'> &
  Pick<ComponentProps<typeof ModeLayout>, 'left' | 'right' | 'panelSide'> & {
    onNamePlayer: (playerId: string, typedName: string) => void
  }

export function PitchWithPanel({ players, ball, attackingTeam, visitingOrder, left, right, panelSide, onNamePlayer }: Props) {
  const selection = usePlayerSelection({ players, ball })
  const panel = selection.subject && (
    <PlayerPanel
      subject={selection.subject}
      panelRef={selection.panelRef}
      closeButtonRef={selection.closeButtonRef}
      close={selection.closePanel}
      onRemovedWithFocus={selection.takeBackLostFocus}
      nameField={{
        inputRef: selection.nameBoxRef,
        save: (typedName) => {
          if (selection.selectedId !== null) onNamePlayer(selection.selectedId, typedName)
        },
        returnToPlayer: selection.returnToPlayer,
        onGrow: selection.keepSelectedAbovePanel,
      }}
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
        onSelect={selection.select}
        onOpen={selection.openPanel}
        onVisit={selection.keepVisitedAbovePanel}
      />
    </ModeLayout>
  )
}
