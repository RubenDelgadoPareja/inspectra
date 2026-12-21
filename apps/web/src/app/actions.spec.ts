/** @jest-environment node */
import { revalidatePath } from 'next/cache'
import {
  EmailTakenError,
  InvalidCredentialsError,
  InvalidWebsiteUrlError,
  UnauthorizedError,
} from '@/domain/errors'
import { authGateway, websiteGateway, workspaceGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'
import { logInAction, logOutAction, registerAction } from './(auth)/actions'
import { addWebsiteAction, deleteWebsiteAction } from './dashboard/actions'

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }))
jest.mock('@/infrastructure/session-store', () => ({
  cookieSessionStore: { getToken: jest.fn(), start: jest.fn(), end: jest.fn() },
}))
jest.mock('@/infrastructure/gateways', () => ({
  authGateway: { register: jest.fn(), logIn: jest.fn() },
  workspaceGateway: { getMine: jest.fn() },
  websiteGateway: { list: jest.fn(), create: jest.fn(), delete: jest.fn() },
}))

const auth = jest.mocked(authGateway)
const websites = jest.mocked(websiteGateway)
const sessions = jest.mocked(cookieSessionStore)

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}
/** Next's redirect() throws an error whose digest carries the target. */
const redirectTo = (path: string) => ({ digest: expect.stringContaining(`;${path};`) })

beforeEach(() => {
  jest.resetAllMocks()
  sessions.getToken.mockResolvedValue('jwt')
  jest.mocked(workspaceGateway.getMine).mockResolvedValue({ id: 'w1', name: 'Agency' })
})

const account = { email: 'a@example.com', password: 'password123', workspaceName: 'Agency' }

it('logs in and opens the dashboard', async () => {
  auth.logIn.mockResolvedValue('new')
  await expect(logInAction({}, form(account))).rejects.toMatchObject(redirectTo('/dashboard'))
  expect(sessions.start).toHaveBeenCalledWith('new')
})

it('keeps the email but never the password after a failed login', async () => {
  auth.logIn.mockRejectedValue(new InvalidCredentialsError())
  await expect(logInAction({}, form(account))).resolves.toEqual({
    message: 'Incorrect email or password.',
    values: { email: account.email },
  })
})

it('reports a taken email on its field', async () => {
  auth.register.mockRejectedValue(new EmailTakenError())
  await expect(registerAction({}, form(account))).resolves.toEqual({
    fieldErrors: { email: 'This email is already registered.' },
    values: { email: account.email, workspaceName: 'Agency' },
  })
})

it('logs out', async () => {
  await expect(logOutAction()).rejects.toMatchObject(redirectTo('/login'))
  expect(sessions.end).toHaveBeenCalled()
})

it('adds a website and refreshes the list', async () => {
  await expect(addWebsiteAction({}, form({ url: 'example.com' }))).resolves.toEqual({
    success: 'Website added.',
  })
  expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
})

it('reports a rejected URL on its field', async () => {
  websites.create.mockRejectedValue(new InvalidWebsiteUrlError('Not allowed'))
  await expect(addWebsiteAction({}, form({ url: 'localhost', name: 'x' }))).resolves.toEqual({
    fieldErrors: { url: 'Not allowed' },
    values: { url: 'localhost', name: 'x' },
  })
})

it('ends the session when the token is rejected during an action', async () => {
  websites.create.mockRejectedValue(new UnauthorizedError())
  await expect(addWebsiteAction({}, form({ url: 'example.com' }))).rejects.toMatchObject(
    redirectTo('/login?expired=1'),
  )
  websites.delete.mockRejectedValue(new UnauthorizedError())
  await expect(deleteWebsiteAction('s1')).rejects.toMatchObject(redirectTo('/login?expired=1'))
  expect(sessions.end).toHaveBeenCalledTimes(2)
})

it('logs unexpected failures and shows generic copy', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {})
  websites.delete.mockRejectedValue(new Error('ECONNREFUSED 10.0.0.1'))
  const result = await deleteWebsiteAction('s1')
  expect(result.error).toMatch(/try again/i)
  expect(result.error).not.toMatch(/ECONNREFUSED/)
  expect(log).toHaveBeenCalled()
})
