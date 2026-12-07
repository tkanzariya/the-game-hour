import { useMemo, useState } from 'react'
import {
  ChoiceField,
  FileDropzone,
  QualificationField,
  TextField,
} from '@/components/booking'
import { FormSheet } from '@/components/ops/inventory/FormSheet'
import { MAX_RESUME_BYTES } from '@/lib/coach'
import { saveTeamMember, teamResumeUrl } from '@/lib/ops/api'
import type { OpsTeamMember, TeamMemberErrors, TeamMemberInput } from '@/lib/ops/types'

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

type CoachFormSheetProps = {
  open: boolean
  /** null = adding someone new. */
  member: OpsTeamMember | null
  csrf: string
  onClose: () => void
  onSaved: (team: OpsTeamMember[], id: number) => void
}

function initialValues(member: OpsTeamMember | null): TeamMemberInput {
  return {
    name: member?.name ?? '',
    phone: member?.phone ?? '',
    email: member?.email ?? '',
    date_of_birth: member?.date_of_birth?.slice(0, 10) ?? '',
    address: member?.address ?? '',
    qualification: member?.qualification ?? '',
    employment_status: member?.employment_status ?? '',
    previous_company: member?.previous_company ?? '',
    previous_post: member?.previous_post ?? '',
    referral: member?.referral ?? '',
    has_vehicle: member?.has_vehicle ? 'yes' : 'no',
    willing_to_travel: member?.willing_to_travel ? 'yes' : 'no',
    status: member?.status ?? 'active',
    remove_resume: false,
  }
}

/** Add or edit a coach. Mount a fresh one (change its `key`) each time it opens. */
export function CoachFormSheet({
  open,
  member,
  csrf,
  onClose,
  onSaved,
}: CoachFormSheetProps) {
  const initial = useMemo(() => initialValues(member), [member])
  const [form, setForm] = useState<TeamMemberInput>(initial)
  const [resume, setResume] = useState<File | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [serverErrors, setServerErrors] = useState<TeamMemberErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const dirty = resume !== null || JSON.stringify(form) !== JSON.stringify(initial)

  const clientErrors = useMemo(() => {
    const errors: TeamMemberErrors = {}
    if (!form.name.trim()) errors.name = 'Enter the name.'
    const digits = form.phone.replace(/\D+/g, '')
    if (digits.length < 10 || digits.length > 15)
      errors.phone = 'Enter a 10 digit mobile number.'
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (resume && resume.size > MAX_RESUME_BYTES) {
      errors.resume = 'That file is too large. The limit is 5 MB.'
    }
    return errors
  }, [form, resume])
  const errors: TeamMemberErrors = attempted
    ? { ...clientErrors, ...serverErrors }
    : serverErrors

  const patch = <K extends keyof TeamMemberInput>(
    key: K,
    value: TeamMemberInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
    setServerErrors((current) => {
      if (!current[key]) return current
      const rest = { ...current }
      delete rest[key]
      return rest
    })
  }

  const submit = async () => {
    setAttempted(true)
    setFormError(null)
    if (Object.keys(clientErrors).length > 0) return
    setSaving(true)
    const result = await saveTeamMember(member?.id ?? null, form, resume, csrf)
    setSaving(false)
    if (!result.ok) {
      setServerErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return
    }
    onSaved(result.team, result.id)
  }

  const keepsResume = Boolean(member?.has_resume) && !form.remove_resume && !resume

  return (
    <FormSheet
      open={open}
      title={member ? 'Edit Coach' : 'New Coach'}
      submitLabel={member ? 'Save' : 'Add Coach'}
      saving={saving}
      dirty={dirty}
      error={formError}
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <TextField
          id="coach-name"
          label="Full Name"
          required
          autoComplete="off"
          maxLength={120}
          value={form.name}
          error={errors.name}
          onChange={(e) => patch('name', e.target.value)}
        />
        <TextField
          id="coach-phone"
          label="Mobile"
          required
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={form.phone}
          error={errors.phone}
          onChange={(e) => patch('phone', e.target.value)}
        />
        <TextField
          id="coach-email"
          label="Email"
          type="email"
          autoComplete="off"
          value={form.email}
          error={errors.email}
          onChange={(e) => patch('email', e.target.value)}
        />
        <TextField
          id="coach-dob"
          label="Date of Birth"
          type="date"
          value={form.date_of_birth}
          error={errors.date_of_birth}
          onChange={(e) => patch('date_of_birth', e.target.value)}
        />
        <TextField
          id="coach-address"
          label="Address"
          maxLength={500}
          autoComplete="off"
          className="sm:col-span-2"
          value={form.address}
          error={errors.address}
          onChange={(e) => patch('address', e.target.value)}
        />
        <QualificationField
          id="coach-qualification"
          value={form.qualification}
          error={errors.qualification}
          onChange={(value) => patch('qualification', value)}
        />
        <ChoiceField
          id="coach-employment"
          label="Employment Status"
          options={[
            { value: 'Employed', label: 'Employed' },
            { value: 'Unemployed', label: 'Unemployed' },
          ]}
          value={form.employment_status}
          error={errors.employment_status}
          onChange={(value) => patch('employment_status', value)}
        />
        <TextField
          id="coach-company"
          label="Company"
          maxLength={255}
          autoComplete="off"
          value={form.previous_company}
          error={errors.previous_company}
          onChange={(e) => patch('previous_company', e.target.value)}
        />
        <TextField
          id="coach-post"
          label="Post"
          maxLength={255}
          autoComplete="off"
          value={form.previous_post}
          error={errors.previous_post}
          onChange={(e) => patch('previous_post', e.target.value)}
        />
        <ChoiceField
          id="coach-vehicle"
          label="Has a Vehicle"
          options={YES_NO}
          value={form.has_vehicle}
          onChange={(value) => patch('has_vehicle', value === 'yes' ? 'yes' : 'no')}
        />
        <ChoiceField
          id="coach-travel"
          label="Can Travel to Other Cities"
          options={YES_NO}
          value={form.willing_to_travel}
          onChange={(value) =>
            patch('willing_to_travel', value === 'yes' ? 'yes' : 'no')
          }
        />
        <ChoiceField
          id="coach-status"
          label="Status"
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          value={form.status}
          error={errors.status}
          onChange={(value) =>
            patch('status', value === 'inactive' ? 'inactive' : 'active')
          }
        />
        <TextField
          id="coach-referral"
          label="Referred By"
          maxLength={255}
          autoComplete="off"
          value={form.referral}
          error={errors.referral}
          onChange={(e) => patch('referral', e.target.value)}
        />
      </div>

      {keepsResume && member ? (
        <div className="border-base-300 rounded-box flex flex-wrap items-center justify-between gap-3 border p-3">
          <p className="font-medium">Resume on file</p>
          <div className="flex gap-2">
            <a
              href={teamResumeUrl(member.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm h-10"
            >
              Open
            </a>
            <button
              type="button"
              className="btn btn-sm btn-ghost text-error h-10"
              onClick={() => patch('remove_resume', true)}
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <FileDropzone
          id="coach-resume"
          label="Resume"
          accept=".pdf,.doc,.docx,image/jpeg,image/png"
          hint="PDF, Word, JPG or PNG, up to 5 MB."
          file={resume}
          error={errors.resume}
          onChange={(file) => setResume(file)}
        />
      )}
    </FormSheet>
  )
}
