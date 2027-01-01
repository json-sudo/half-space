import { useState } from 'react'
import { Route, Switch, useRoute } from 'wouter'
import { AnnouncementsProvider } from '../announcements/AnnouncementsProvider'
import { ControlsScreenProvider } from '../controls-screen/ControlsScreenProvider'
import { FmModePlanProvider } from '../fm-mode/FmModePlanProvider'
import { NormalModePlanProvider } from '../normal-mode/NormalModePlanProvider'
import styles from './App.module.scss'
import { CrashBoundary } from './CrashBoundary'
import { ErrorPage } from './ErrorPage'
import { FmModeScreen } from './FmModeScreen'
import { Header } from './header/Header'
import { NormalModeScreen } from './NormalModeScreen'
import { fmModePage, normalModePage } from './pages'

export function App() {
  const [isNormalModeOpen] = useRoute(normalModePage.pattern)
  const [hasModeCrashed, setHasModeCrashed] = useState(false)

  return (
    <CrashBoundary hasOwnMain warning={`Trying again starts ${normalModePage.name} and ${fmModePage.name} afresh.`}>
      <NormalModePlanProvider isNormalModeOpen={isNormalModeOpen}>
        <FmModePlanProvider>
          <ControlsScreenProvider>
            <AnnouncementsProvider>
              <Header hasModeCrashed={hasModeCrashed} />
              <main className={styles['main']} tabIndex={-1}>
                <Switch>
                  <Route path={normalModePage.pattern}>
                    <NormalModeScreen onCrashChange={setHasModeCrashed} />
                  </Route>
                  <Route path={fmModePage.pattern}>
                    <FmModeScreen onCrashChange={setHasModeCrashed} />
                  </Route>
                  <Route>
                    <ErrorPage />
                  </Route>
                </Switch>
              </main>
            </AnnouncementsProvider>
          </ControlsScreenProvider>
        </FmModePlanProvider>
      </NormalModePlanProvider>
    </CrashBoundary>
  )
}
