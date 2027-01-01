import { Component, type ReactNode } from 'react'
import appStyles from './App.module.scss'
import styles from './CrashBoundary.module.scss'

type Props = {
  children: ReactNode
  hasOwnMain?: boolean
  warning?: string | null
  onTryAgain?: () => void
  onCrashChange?: (hasCrashed: boolean) => void
}
type State = { hasCrashed: boolean }

export class CrashBoundary extends Component<Props, State> {
  override state: State = { hasCrashed: false }

  static getDerivedStateFromError(): State {
    return { hasCrashed: true }
  }

  override componentDidMount() {
    this.props.onCrashChange?.(this.state.hasCrashed)
  }

  override componentDidUpdate(_previousProps: Props, previousState: State) {
    if (previousState.hasCrashed !== this.state.hasCrashed) {
      this.props.onCrashChange?.(this.state.hasCrashed)
    }
  }

  override componentWillUnmount() {
    this.props.onCrashChange?.(false)
  }

  tryAgain = () => {
    this.props.onTryAgain?.()
    this.setState({ hasCrashed: false }, () => document.querySelector('main')?.focus())
  }

  override render() {
    if (!this.state.hasCrashed) {
      return this.props.children
    }

    const message = (
      <div role="alert">
        <h1>Something went wrong.</h1>
        {this.props.warning && <p className={styles['warning']}>{this.props.warning}</p>}
        <button type="button" className={styles['button']} onClick={this.tryAgain}>
          Try again
        </button>
      </div>
    )

    if (!this.props.hasOwnMain) {
      return message
    }

    return (
      <main className={appStyles['main']} tabIndex={-1}>
        {message}
      </main>
    )
  }
}
