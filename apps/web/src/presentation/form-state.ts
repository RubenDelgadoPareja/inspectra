export interface FormState<Field extends string> {
  /** Error that concerns the form as a whole */
  message?: string
  fieldErrors?: Partial<Record<Field, string>>
  /** What the user typed, so a failed submission does not lose it */
  values?: Partial<Record<Field, string>>
  success?: string
}

export type FormAction<Field extends string> = (
  previous: FormState<Field>,
  data: FormData,
) => Promise<FormState<Field>>

export type LoginField = 'email'
export type RegisterField = 'email' | 'workspaceName'
export type WebsiteField = 'url' | 'name'

export function textField(data: FormData, name: string): string {
  const value = data.get(name)
  return typeof value === 'string' ? value : ''
}
