'use server'

import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import { mutateWithSession } from '@/app/_server/session'
import * as websites from '@/application/websites'
import { InvalidWebsiteUrlError } from '@/domain/errors'
import { websiteGateway, workspaceGateway } from '@/infrastructure/gateways'
import { errorCopy } from '@/presentation/error-copy'
import { textField, type FormState, type WebsiteField } from '@/presentation/form-state'

const deps = { workspaces: workspaceGateway, websites: websiteGateway }

export async function addWebsiteAction(
  _previous: FormState<WebsiteField>,
  data: FormData,
): Promise<FormState<WebsiteField>> {
  const values = { url: textField(data, 'url'), name: textField(data, 'name') }
  try {
    await mutateWithSession((token) => websites.addWebsite(deps, token, values))
  } catch (error) {
    unstable_rethrow(error)
    return error instanceof InvalidWebsiteUrlError
      ? { fieldErrors: { url: errorCopy(error) }, values }
      : { message: errorCopy(error), values }
  }
  revalidatePath('/dashboard')
  return { success: 'Website added.' }
}

export async function deleteWebsiteAction(id: string): Promise<{ error?: string }> {
  try {
    await mutateWithSession((token) => websites.deleteWebsite(deps, token, String(id)))
  } catch (error) {
    unstable_rethrow(error)
    return { error: errorCopy(error) }
  }
  revalidatePath('/dashboard')
  return {}
}
