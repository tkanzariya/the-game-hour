import { useState } from 'react'
import { QUALIFICATIONS } from '@/lib/coach'
import { SelectField, TextField } from './FormFields'

const OTHER = 'Other'

type QualificationFieldProps = {
  id: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  error?: string
}

/** Education dropdown. "Other" opens a box to type it, which also keeps older free-text answers. */
export function QualificationField({
  id,
  value,
  onChange,
  required,
  error,
}: QualificationFieldProps) {
  const listed = QUALIFICATIONS.includes(value)
  const [other, setOther] = useState(value !== '' && !listed)
  const showOther = other || (value !== '' && !listed)

  return (
    <div className="flex flex-col gap-3">
      <SelectField
        id={id}
        label="Education Qualification"
        required={required}
        placeholder="Choose your qualification"
        options={[...QUALIFICATIONS, OTHER].map((item) => ({
          value: item,
          label: item,
        }))}
        value={showOther ? OTHER : value}
        error={showOther ? undefined : error}
        onChange={(e) => {
          const picked = e.target.value
          setOther(picked === OTHER)
          onChange(picked === OTHER ? '' : picked)
        }}
      />
      {showOther ? (
        <TextField
          id={`${id}-other`}
          label="Your Qualification"
          required={required}
          maxLength={255}
          value={value}
          error={error}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : null}
    </div>
  )
}
