import { forwardRef, type ReactNode } from "react";
import BootstrapCard from "react-bootstrap/Card";

export interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  footer?: ReactNode;
  className?: string;
  shadow?: "none" | "sm" | "md" | "lg";
  noPadding?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      title,
      subtitle,
      footer,
      className = "",
      shadow = "sm",
      noPadding,
    },
    ref,
  ) => {
    const shadowClass = shadow !== "none" ? `shadow-${shadow}` : "";
    const cardClassName = `${shadowClass} ${className}`.trim();

    return (
      <BootstrapCard ref={ref} className={cardClassName}>
        {(title || subtitle) && (
          <BootstrapCard.Header>
            {title && (
              <BootstrapCard.Title className="mb-0">
                {title}
              </BootstrapCard.Title>
            )}
            {subtitle && (
              <BootstrapCard.Subtitle className="text-muted small mt-1">
                {subtitle}
              </BootstrapCard.Subtitle>
            )}
          </BootstrapCard.Header>
        )}
        <BootstrapCard.Body className={noPadding ? "p-0" : ""}>
          {children}
        </BootstrapCard.Body>
        {footer && <BootstrapCard.Footer>{footer}</BootstrapCard.Footer>}
      </BootstrapCard>
    );
  },
);

Card.displayName = "Card";
