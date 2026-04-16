import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Alert from "react-bootstrap/Alert";
import { useNavigate } from "react-router-dom";
import { useImportContext } from "../../../contexts/ImportContext";

export function Step4Success() {
  const { reset } = useImportContext();
  const navigate = useNavigate();

  function handleNewImport() {
    reset();
  }

  function handleViewStores() {
    navigate("/");
  }

  function handleViewHistory() {
    navigate("/imports/history");
  }

  return (
    <Card className="shadow-sm">
      <Card.Body className="text-center py-5">
        <div className="mb-4">
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              backgroundColor: "#d4edda",
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#28a745"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
        </div>

        <h3 className="mb-3">Import Complete!</h3>
        <p className="text-muted mb-4">
          Your pricing data has been successfully imported into the system.
        </p>

        <Alert variant="success" className="text-start mb-4">
          <div className="fw-semibold mb-2">What happens next?</div>
          <ul className="mb-0 small">
            <li>Valid pricing records have been added to the pricing table</li>
            <li>You can view pricing data from the store detail pages</li>
            <li>Any errors have been logged for your review</li>
          </ul>
        </Alert>

        <div className="d-flex gap-2 justify-content-center">
          <Button variant="outline-primary" onClick={handleNewImport}>
            Import Another File
          </Button>
          <Button variant="outline-secondary" onClick={handleViewStores}>
            View Stores
          </Button>
          <Button variant="primary" onClick={handleViewHistory}>
            View Import History
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}
