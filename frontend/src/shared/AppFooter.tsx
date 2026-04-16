import Container from "react-bootstrap/Container";

export function AppFooter() {
  return (
    <footer className="bg-dark text-light py-3">
      <Container className="d-flex flex-column flex-sm-row gap-2 align-items-sm-center justify-content-between">
        <small className="text-light-emphasis">
          © {new Date().getFullYear()} Retail Stores Chain
        </small>
      </Container>
    </footer>
  );
}
