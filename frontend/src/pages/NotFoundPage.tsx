import Button from 'react-bootstrap/Button'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="text-center py-5">
      <h1 className="h3">Page not found</h1>
      <p className="text-muted mb-4">The page you’re looking for doesn’t exist.</p>
      <Link to="/" className="d-inline-block">
        <Button variant="primary">Go to Home</Button>
      </Link>
    </div>
  )
}

