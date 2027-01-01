import { Route, Switch, useRoute } from 'wouter'
import { FmModePlanProvider } from '../fm-mode/FmModePlanProvider'
import { NormalModePlanProvider } from '../normal-mode/NormalModePlanProvider'
import styles from './App.module.scss'
import { CrashBoundary } from './CrashBoundary'
import { ErrorPage } from './ErrorPage'
import { FmModeScreen } from './FmModeScreen'
import { Header } from './Header'
import { NormalModeScreen } from './NormalModeScreen'
import { fmModePage, normalModePage } from './pages'

export function App() {
  const [isNormalModeOpen] = useRoute(normalModePage.pattern)

  return (
    <CrashBoundary hasOwnMain warning={`Trying again starts ${normalModePage.name} and ${fmModePage.name} afresh.`}>
      <NormalModePlanProvider isNormalModeOpen={isNormalModeOpen}>
        <FmModePlanProvider>
          <Header />
          <main className={styles['main']} tabIndex={-1}>
            <Switch>
              <Route path={normalModePage.pattern}>
                <NormalModeScreen />
              </Route>
              <Route path={fmModePage.pattern}>
                <FmModeScreen />
              </Route>
              <Route>
                <ErrorPage />
              </Route>
            </Switch>
          </main>
        </FmModePlanProvider>
      </NormalModePlanProvider>
    </CrashBoundary>
  )
}
