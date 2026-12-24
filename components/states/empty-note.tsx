interface EmptyNoteProps {
  /** Names the filter that caused it, for example "No sessions from 6 Dec to 8 Dec." */
  message: string;
  /** Leave out when no filter is on, because then there is nothing to clear. */
  onClear?: () => void;
}

/** Stands where a chart or table would be, so an empty one never looks broken. */
export function EmptyNote({ message, onClear }: EmptyNoteProps) {
  return (
    <div role="status" className="grid h-full content-center justify-items-start gap-1 text-sm">
      <p>{message}</p>
      {onClear && (
        <button type="button" onClick={onClear}
          className="h-8 rounded-sm font-medium text-demand-5 underline underline-offset-4 hover:text-ink max-lg:h-11">
          Clear filters
        </button>
      )}
    </div>
  );
}
