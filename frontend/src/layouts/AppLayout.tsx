import { Outlet } from 'react-router-dom'
import Container from 'react-bootstrap/Container'
import { AppFooter } from '../shared/AppFooter'
import { AppHeader } from '../shared/AppHeader'

export function AppLayout() {
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main py-4">
        <Container>
          <Outlet />
        </Container>
      </main>
      <AppFooter />
    </div>
  )
}

