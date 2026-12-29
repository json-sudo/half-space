import { Route, Switch } from 'wouter'
import { FmMode } from '../fm-mode/FmMode'
import { NormalMode } from '../normal-mode/NormalMode'
import { fmMode, normalMode } from './addresses'
import styles from './App.module.scss'
import { ErrorPage } from './ErrorPage'
import { Header } from './Header'
import { ModeScreen } from './ModeScreen'

export function App() {
  return (
    <>
      <Header />
      <main className={styles['main']} tabIndex={-1}>
        <Switch>
          <Route path={normalMode.pattern}>
            <ModeScreen key="normal-mode" page="normal-mode">
              <NormalMode />
            </ModeScreen>
          </Route>
          <Route path={fmMode.pattern}>
            <ModeScreen key="fm-mode" page="fm-mode">
              <FmMode />
            </ModeScreen>
          </Route>
          <Route>
            <ErrorPage />
          </Route>
        </Switch>
      </main>
    </>
  )
}
