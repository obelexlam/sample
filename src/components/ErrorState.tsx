interface Props {
  message: string;
  onRetry: () => void;
}

/** Shown when there is no forecast to display and none can be loaded. */
export default function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="error" role="alert">
      <div className="error__icon" aria-hidden="true">
        ☁️
      </div>
      <h1 className="error__title">Can't show the weather</h1>
      <p className="error__message">{message}</p>
      <button className="button" type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
