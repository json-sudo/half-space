import { Component, type MouseEvent, type ReactNode } from 'react'
import styles from './CrashBoundary.module.scss'

type Props = { children: ReactNode }
type State = { hasCrashed: boolean }

export class CrashBoundary extends Component<Props, State> {
  override state: State = { hasCrashed: false }

  static getDerivedStateFromError(): State {
    return { hasCrashed: true }
  }

  tryAgain = (event: MouseEvent<HTMLButtonElement>) => {
    const main = event.currentTarget.closest('main')
    this.setState({ hasCrashed: false }, () => main?.focus())
  }

  override render() {
    if (!this.state.hasCrashed) {
      return this.props.children
    }

    return (
      <div role="alert">
        <p>Something went wrong.</p>
        <button type="button" className={styles['button']} onClick={this.tryAgain}>
          Try again
        </button>
      </div>
    )
  }
}
