'use server'

import { redirect } from 'next/navigation'
import * as auth from '@/application/auth'
import { EmailTakenError } from '@/domain/errors'
import { authGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'
import { errorCopy } from '@/presentation/error-copy'
import {
  textField,
  type FormState,
  type LoginField,
  type RegisterField,
} from '@/presentation/form-state'

const deps = { auth: authGateway, sessions: cookieSessionStore }

export async function logInAction(
  _previous: FormState<LoginField>,
  data: FormData,
): Promise<FormState<LoginField>> {
  const email = textField(data, 'email')
  try {
    await auth.logIn(deps, { email, password: textField(data, 'password') })
  } catch (error) {
    return { message: errorCopy(error), values: { email } }
  }
  redirect('/dashboard')
}

export async function registerAction(
  _previous: FormState<RegisterField>,
  data: FormData,
): Promise<FormState<RegisterField>> {
  const values = {
    email: textField(data, 'email'),
    workspaceName: textField(data, 'workspaceName'),
  }
  try {
    await auth.register(deps, { ...values, password: textField(data, 'password') })
  } catch (error) {
    return error instanceof EmailTakenError
      ? { fieldErrors: { email: errorCopy(error) }, values }
      : { message: errorCopy(error), values }
  }
  redirect('/dashboard')
}

export async function logOutAction(): Promise<void> {
  await cookieSessionStore.end()
  redirect('/login')
}
