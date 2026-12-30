import { Route, Switch } from 'wouter'
import { FmMode } from '../fm-mode/FmMode'
import { NormalMode } from '../normal-mode/NormalMode'
import styles from './App.module.scss'
import { ErrorPage } from './ErrorPage'
import { Header } from './Header'
import { ModeScreen } from './ModeScreen'
import { fmModePage, normalModePage } from './pages'

export function App() {
  return (
    <>
      <Header />
      <main className={styles['main']} tabIndex={-1}>
        <Switch>
          <Route path={normalModePage.pattern}>
            <ModeScreen key="normal-mode" page={normalModePage}>
              <NormalMode />
            </ModeScreen>
          </Route>
          <Route path={fmModePage.pattern}>
            <ModeScreen key="fm-mode" page={fmModePage}>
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
