import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddWebsiteForm } from './add-website-form'
import { WebsiteList } from './website-list'

const named = {
  id: 's1',
  url: 'https://example.com',
  name: 'Shop',
  lastAnalysisAt: '2026-12-01T23:30:00.000Z',
}
const unnamed = { id: 's2', url: 'https://blog.example.com', name: null, lastAnalysisAt: null }

describe('AddWebsiteForm', () => {
  const add = async (url: string) => {
    await userEvent.type(screen.getByLabelText('URL'), url)
    await userEvent.click(screen.getByRole('button', { name: 'Add website' }))
  }

  it('clears the form and confirms', async () => {
    render(<AddWebsiteForm action={async () => ({ success: 'Website added.' })} />)
    await add('example.com')
    expect(await screen.findByText('Website added.')).toBeInTheDocument()
    expect(screen.getByLabelText('URL')).toHaveValue('')
  })

  it('shows the reason next to the URL and keeps it', async () => {
    render(
      <AddWebsiteForm
        action={async () => ({
          fieldErrors: { url: 'Localhost URLs are not allowed' },
          values: { url: 'localhost' },
        })}
      />,
    )
    await add('localhost')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('URL')).toHaveAccessibleDescription(
      'Localhost URLs are not allowed',
    )
    expect(screen.getByLabelText('URL')).toHaveValue('localhost')
  })
})

describe('WebsiteList', () => {
  it('shows names, URLs and analysis dates', () => {
    render(<WebsiteList websites={[named, unnamed]} deleteAction={jest.fn()} />)
    expect(screen.getByRole('heading', { name: 'Shop' })).toBeInTheDocument()
    expect(screen.getByText('https://example.com')).toBeInTheDocument()
    expect(screen.getByText('Last analyzed Dec 1, 2026')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: unnamed.url })).toBeInTheDocument()
    expect(screen.getByText('Not analyzed yet')).toBeInTheDocument()
  })

  it('invites to add the first website', () => {
    render(<WebsiteList websites={[]} deleteAction={jest.fn()} />)
    expect(screen.getByText('No websites yet')).toBeInTheDocument()
  })
})

describe('deleting a website', () => {
  const openDialog = async (deleteAction: (id: string) => Promise<{ error?: string }>) => {
    render(<WebsiteList websites={[named]} deleteAction={deleteAction} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete Shop' }))
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
      /Shop will be permanently deleted/,
    )
  }

  it('deletes only after confirming', async () => {
    const action = jest.fn().mockResolvedValue({})
    await openDialog(action)
    expect(action).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(action).toHaveBeenCalledWith('s1')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it.each([
    ['Cancel', () => userEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('does nothing on %s and returns focus', async (_name, dismiss) => {
    const action = jest.fn()
    await openDialog(action)
    await dismiss()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Delete Shop' })).toHaveFocus())
    expect(action).not.toHaveBeenCalled()
  })

  it('stays open with the error when the deletion fails', async () => {
    await openDialog(async () => ({ error: 'Please try again.' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})
