import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'

describe('LoginForm', () => {
  it('submits, announces the error and keeps the email', async () => {
    const action = jest.fn(async (_previous: unknown, data: FormData) => ({
      message: 'Incorrect email or password.',
      values: { email: data.get('email') as string },
    }))
    render(<LoginForm action={action} />)

    await userEvent.type(screen.getByLabelText('Email'), 'a@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.')
    expect(screen.getByLabelText('Email')).toHaveValue('a@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('disables the button while submitting', async () => {
    let finish: (state: object) => void = () => {}
    render(<LoginForm action={() => new Promise((resolve) => (finish = resolve))} />)

    await userEvent.type(screen.getByLabelText('Email'), 'a@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    finish({})
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeEnabled()
  })
})

describe('RegisterForm', () => {
  it('links a taken email to its field and to the login page', async () => {
    const action = async (_previous: unknown, data: FormData) => ({
      fieldErrors: { email: 'This email is already registered.' },
      values: {
        email: data.get('email') as string,
        workspaceName: data.get('workspaceName') as string,
      },
    })
    render(<RegisterForm action={action} />)

    await userEvent.type(screen.getByLabelText('Email'), 'a@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.type(screen.getByLabelText(/Workspace name/), 'Agency')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('link', { name: 'Log in instead' })).toHaveAttribute(
      'href',
      '/login',
    )
    const email = screen.getByLabelText('Email')
    expect(email).toBeInvalid()
    expect(email).toHaveAccessibleDescription(/already registered/)
    expect(email).toHaveValue('a@example.com')
    expect(screen.getByLabelText(/Workspace name/)).toHaveValue('Agency')
  })
})
