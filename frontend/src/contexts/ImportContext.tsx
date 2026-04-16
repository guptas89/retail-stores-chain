import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { ImportMapping } from "../api/imports";

type ImportContextType = {
  importId: number | null;
  setImportId: (id: number | null) => void;
  fileName: string | null;
  setFileName: (name: string | null) => void;
  mapping: ImportMapping | null;
  setMapping: (mapping: ImportMapping | null) => void;
  currentStep: number;
  setCurrentStep: (step: number) => void;
  reset: () => void;
};

const ImportContext = createContext<ImportContextType | undefined>(undefined);

export function ImportProvider({ children }: { children: ReactNode }) {
  const [importId, setImportId] = useState<number | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mapping, setMapping] = useState<ImportMapping | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  const reset = () => {
    setImportId(null);
    setFileName(null);
    setMapping(null);
    setCurrentStep(1);
  };

  return (
    <ImportContext.Provider
      value={{
        importId,
        setImportId,
        fileName,
        setFileName,
        mapping,
        setMapping,
        currentStep,
        setCurrentStep,
        reset,
      }}
    >
      {children}
    </ImportContext.Provider>
  );
}

export function useImportContext() {
  const context = useContext(ImportContext);
  if (!context) {
    throw new Error("useImportContext must be used within ImportProvider");
  }
  return context;
}
