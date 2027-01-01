import styles from './CaretIcon.module.scss'

export function CaretIcon() {
  return (
    <svg className={styles['caret']} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
