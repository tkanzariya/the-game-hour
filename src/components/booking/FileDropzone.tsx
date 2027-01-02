import { useCallback, useId, useRef, useState } from 'react'
import { FieldShell } from './FormFields'
import { cn } from '@/utils/cn'

type FileDropzoneProps = {
  id?: string
  label?: string
  required?: boolean
  error?: string
  file: File | null
  onChange: (file: File | null) => void
  accept?: string
  hint?: string
}

export function FileDropzone({
  id: idProp,
  label = 'Payment screenshot',
  required,
  error,
  file,
  onChange,
  accept = 'image/jpeg,image/png,image/webp',
  hint = 'Pick the screenshot from your photos.',
}: FileDropzoneProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const pick = (list: FileList | null) => {
    onChange(list?.[0] ?? null)
  }

  return (
    <FieldShell id={id} label={label} required={required} error={error}>
      <div
        className={cn(
          'rounded-box min-w-0 overflow-hidden border-2 border-dashed p-4',
          dragging ? 'border-secondary bg-base-200' : 'border-base-300 bg-base-200/50',
          error && 'border-error',
          file && !error && 'border-success',
        )}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => pick(e.target.files)}
        />
        <button
          type="button"
          className={cn('btn btn-block btn-lg', !file && 'btn-primary')}
          onClick={() => inputRef.current?.click()}
        >
          {file ? 'Change screenshot' : 'Add payment screenshot'}
        </button>
        {file ? (
          <Preview file={file} />
        ) : (
          <p className="mt-2 text-center text-sm leading-snug text-base-content/70">
            {hint}
          </p>
        )}
      </div>
      {file ? (
        <button
          type="button"
          className="btn btn-ghost btn-xs mt-2 self-start text-error"
          onClick={() => {
            onChange(null)
            if (inputRef.current) inputRef.current.value = ''
          }}
        >
          Remove screenshot
        </button>
      ) : null}
    </FieldShell>
  )
}

/** The chosen image, so a wrong one is noticed before it is sent. */
function Preview({ file }: { file: File }) {
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return
      const url = URL.createObjectURL(file)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file],
  )

  return (
    <img
      ref={show}
      alt="The screenshot you chose"
      className="mx-auto mt-3 max-h-72 w-auto max-w-full border border-base-300"
    />
  )
}
