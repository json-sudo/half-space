import styles from './HeldShadow.module.scss'

// In the units of a player, who is 100 across
const DROP = 22
const BLUR = 14

export function HeldShadow({ id }: { id: string }) {
  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow className={styles['shadow']} dx="0" dy={DROP} stdDeviation={BLUR} />
    </filter>
  )
}
