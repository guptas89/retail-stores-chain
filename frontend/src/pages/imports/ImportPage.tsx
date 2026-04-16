import { ImportProvider, useImportContext } from "../../contexts/ImportContext";
import { Step1Upload } from "./steps/Step1Upload";
import { Step2Mapping } from "./steps/Step2Mapping";
import { Step3Preview } from "./steps/Step3Preview";
import { Step4Success } from "./steps/Step4Success";

function ImportWizard() {
  const { currentStep, fileName, importId } = useImportContext();

  return (
    <>
      <div className="mb-4">
        <h1 className="h3 mb-1">Import Pricing Data</h1>
        <p className="text-muted mb-3">
          Upload and import pricing data from CSV files in 4 simple steps.
        </p>

        {/* Progress Indicator */}
        <div className="d-flex align-items-center gap-2 mb-4">
          {[1, 2, 3, 4].map((step) => (
            <div key={step} className="d-flex align-items-center flex-grow-1">
              <div
                className={`d-flex align-items-center justify-content-center rounded-circle ${
                  currentStep === step
                    ? "bg-primary text-white"
                    : currentStep > step
                      ? "bg-success text-white"
                      : "bg-light text-muted"
                }`}
                style={{
                  width: "32px",
                  height: "32px",
                  fontWeight: 600,
                  fontSize: "14px",
                }}
              >
                {currentStep > step ? "✓" : step}
              </div>
              <div className="flex-grow-1 mx-2">
                {step < 4 && (
                  <div
                    className={`${currentStep > step ? "bg-success" : "bg-light"}`}
                    style={{ height: "2px" }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="d-flex justify-content-between text-muted small mb-4">
          <div className={currentStep === 1 ? "fw-semibold text-dark" : ""}>
            Upload
          </div>
          <div className={currentStep === 2 ? "fw-semibold text-dark" : ""}>
            Mapping
          </div>
          <div className={currentStep === 3 ? "fw-semibold text-dark" : ""}>
            Preview
          </div>
          <div className={currentStep === 4 ? "fw-semibold text-dark" : ""}>
            Success
          </div>
        </div>

        {/* File Info */}
        {fileName && importId && (
          <div className="alert alert-info mb-4">
            <div className="d-flex align-items-center gap-2">
              <div>📄</div>
              <div>
                <strong>File:</strong> {fileName}{" "}
                <span className="text-muted mx-2">|</span>
                <strong>Import ID:</strong> {importId}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Step Content */}
      <div>
        {currentStep === 1 && <Step1Upload />}
        {currentStep === 2 && <Step2Mapping />}
        {currentStep === 3 && <Step3Preview />}
        {currentStep === 4 && <Step4Success />}
      </div>
    </>
  );
}

export function ImportPage() {
  return (
    <ImportProvider>
      <ImportWizard />
    </ImportProvider>
  );
}
