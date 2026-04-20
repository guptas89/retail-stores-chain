import { forwardRef } from "react";
import BootstrapButton, {
  type ButtonProps as BootstrapButtonProps,
} from "react-bootstrap/Button";
import Spinner from "react-bootstrap/Spinner";

export interface ButtonProps extends BootstrapButtonProps {
  loading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ loading, loadingText, icon, children, disabled, ...props }, ref) => {
    return (
      <BootstrapButton ref={ref} disabled={disabled || loading} {...props}>
        {loading ? (
          <>
            <Spinner
              as="span"
              animation="border"
              size="sm"
              role="status"
              aria-hidden="true"
              className="me-2"
            />
            {loadingText || children}
          </>
        ) : (
          <>
            {icon && <span className="me-2">{icon}</span>}
            {children}
          </>
        )}
      </BootstrapButton>
    );
  },
);

Button.displayName = "Button";
