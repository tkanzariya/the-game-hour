import { useEffect, useRef, type PointerEvent } from 'react'
import { useLightbox } from './LightboxContext'

/** How far a finger has to travel to change the photo. */
const SWIPE = 50

/** Full-screen photo viewer. The browser's own dialog handles Escape, focus and the page behind it. */
export default function ImageLightbox() {
  const { isOpen, items, index, close, goNext, goPrev } = useLightbox()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const startX = useRef<number | null>(null)
  const current = items[index]
  const many = items.length > 1

  useEffect(() => {
    const dialog = dialogRef.current
    if (isOpen && !dialog?.open) dialog?.showModal()
    if (!isOpen && dialog?.open) dialog.close()
  }, [isOpen])

  const onPointerUp = (event: PointerEvent) => {
    if (startX.current === null) return
    const moved = event.clientX - startX.current
    startX.current = null
    if (!many || Math.abs(moved) < SWIPE) return
    if (moved < 0) goNext()
    else goPrev()
  }

  return (
    <dialog
      ref={dialogRef}
      className="g-viewer"
      aria-label="Photo viewer"
      onClose={close}
      onKeyDown={(event) => {
        if (many && event.key === 'ArrowRight') goNext()
        if (many && event.key === 'ArrowLeft') goPrev()
      }}
    >
      {isOpen && current ? (
        <>
          <div className="g-viewer-top">
            <span aria-live="polite">
              {many ? `${index + 1} of ${items.length}` : null}
            </span>
            <button type="button" onClick={close}>
              Close
            </button>
          </div>
          <img
            key={current.src}
            src={current.srcFull ?? current.src}
            alt={current.alt}
            draggable={false}
            onPointerDown={(event) => {
              startX.current = event.clientX
            }}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              startX.current = null
            }}
          />
          <div className="g-viewer-foot">
            <p>{current.caption}</p>
            {many ? (
              <div className="flex gap-6">
                <button type="button" onClick={goPrev}>
                  Previous
                </button>
                <button type="button" onClick={goNext}>
                  Next
                </button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </dialog>
  )
}
