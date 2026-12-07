import { cn } from '@/utils/cn'
import { FieldShell } from './FormFields'

type ChoiceFieldProps = {
  id: string
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  required?: boolean
  error?: string
  className?: string
}

/** One choice from two or three, shown as buttons side by side (Yes / No and the like). */
export function ChoiceField({
  id,
  label,
  options,
  value,
  onChange,
  required,
  error,
  className,
}: ChoiceFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      error={error}
      className={className}
    >
      <div role="radiogroup" aria-label={label} className="join w-full">
        {options.map((option, index) => {
          const selected = value === option.value
          return (
            <button
              key={option.value}
              // The first button carries the id, so the form can focus a missing answer.
              id={index === 0 ? id : undefined}
              type="button"
              role="radio"
              aria-checked={selected}
              className={cn(
                'btn join-item h-11 flex-1',
                selected ? 'btn-primary' : 'btn-outline border-base-content/25',
                error && !selected && 'border-error',
              )}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </FieldShell>
  )
}
