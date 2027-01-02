/** What is happening after Submit: `sent` runs from 0 to 1 while the screenshot uploads. */
export function UploadProgress({ sent }: { sent: number }) {
  const uploading = sent < 1
  const percent = Math.round(sent * 100)

  return (
    <div role="status" className="w-full">
      <p className="flex items-center justify-center gap-2 text-center font-semibold">
        <span className="loading loading-spinner loading-sm" aria-hidden />
        {uploading ? `Uploading your screenshot ${percent}%` : 'Saving your booking…'}
      </p>
      <progress
        className="progress progress-secondary mt-2 h-3 w-full"
        // With no value the bar moves by itself: the server is working and there is no percentage.
        value={uploading ? percent : undefined}
        max={100}
        aria-label="Upload progress"
      />
      <p className="text-center text-sm">Please keep this page open.</p>
    </div>
  )
}
