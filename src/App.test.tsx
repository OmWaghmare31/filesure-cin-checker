// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { sampleBulkInput } from './lib/sampleData'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function enter(value: string) {
  fireEvent.change(screen.getByLabelText('CIN and LLPIN input'), { target: { value } })
}

function check() {
  fireEvent.click(screen.getByRole('button', { name: 'Check codes' }))
}

describe('checker interaction and edge cases', () => {
  it('handles empty input inline and clears stale results when input is emptied', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Clear' }).hasAttribute('disabled')).toBe(true)
    check()
    expect(screen.getByText('Enter at least one CIN or LLPIN to check.')).toBeTruthy()
    enter('AAA-1234')
    check()
    expect(screen.getByText('Results overview')).toBeTruthy()
    enter('   \n\n ')
    expect(screen.queryByText('Results overview')).toBeNull()
    check()
    expect(screen.getByText('Enter at least one CIN or LLPIN to check.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect((screen.getByLabelText('CIN and LLPIN input') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getByRole('button', { name: 'Clear' }).hasAttribute('disabled')).toBe(true)
  })

  it('loads the sample into both empty and populated input', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }))
    const input = screen.getByLabelText('CIN and LLPIN input') as HTMLTextAreaElement
    expect(input.value).toBe(sampleBulkInput)
    enter('existing input')
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }))
    expect(input.value).toBe('existing input')
    expect(screen.getByText('Replace current text?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(input.value).toBe('existing input')
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }))
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    expect(input.value).toBe(sampleBulkInput)
    check()
    expect(screen.getByText('Results overview')).toBeTruthy()
  })

  it('filters all-invalid results and exports without requiring a valid row', () => {
    const createObjectURL = vi.fn(() => 'blob:results')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<App />)
    enter(Array.from({ length: 10 }, (_, index) => 'garbage ' + index).join('\n'))
    check()
    expect(screen.getByRole('button', { name: 'Total 10' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Invalid format 10' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy valid' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Copy invalid' }).hasAttribute('disabled')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Format valid' }))
    expect(screen.getByText('No rows match this search or filter.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Invalid format' }))
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(11)
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
  })

  it('disables all output after edits until the next check, even if the edit is reversed', () => {
    render(<App />)
    enter('AAA-1234\nbad input')
    check()
    const actions = ['Export CSV', 'Copy valid', 'Copy invalid']
    for (const name of actions) expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(false)
    enter('AAA-1234\nchanged')
    expect(screen.getByText('Input changed — recheck to update results')).toBeTruthy()
    for (const name of actions) expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(true)
    enter('AAA-1234\nbad input')
    for (const name of actions) expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(true)
    check()
    expect(screen.queryByText('Input changed — recheck to update results')).toBeNull()
    for (const name of actions) expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(false)
  })

  it('shows skipped header and blank counts and historical notes', () => {
    render(<App />)
    enter('CIN\n\nL17110MH1973PLC019786')
    check()
    expect(screen.getByText('Header lines skipped: 1')).toBeTruthy()
    expect(screen.getByText('Blank lines skipped: 1')).toBeTruthy()
    const toggle = document.querySelector<HTMLButtonElement>('.code-toggle')!
    fireEvent.click(toggle)
    expect(within(screen.getByRole('table')).getByText(/State\/ROC note · Maharashtra/)).toBeTruthy()
  })

  it('paginates large inputs and resets the page when searching or filtering', () => {
    render(<App />)
    enter(Array.from({ length: 5001 }, (_, index) => index % 2 ? 'AAA-1234' : 'L17110MH1973PLC019786').join('\n'))
    expect(screen.getByText(/This input has over 5,000 lines/)).toBeTruthy()
    check()
    expect(screen.getByText('Showing 1–50 of 5,001 matching rows')).toBeTruthy()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(51)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Showing 51–100 of 5,001 matching rows')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Search results'), { target: { value: 'AAA-1234' } })
    expect(screen.getByText('Page 1 of 50')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Duplicates' }))
    expect(screen.getByText('Page 1 of 50')).toBeTruthy()
  }, 15000)

  it('expands long and non-ASCII entries with keyboard controls', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    enter('X'.repeat(250) + '\nAAA-12😀4')
    check()
    const toggle = container.querySelector<HTMLButtonElement>('.code-toggle')
    expect(toggle).toBeTruthy()
    toggle!.focus()
    await user.keyboard('{Enter}')
    expect(toggle!.getAttribute('aria-expanded')).toBe('true')
    expect(container.querySelectorAll('.desktop-results .anatomy-char')).toHaveLength(250)
    await user.keyboard(' ')
    expect(toggle!.getAttribute('aria-expanded')).toBe('false')
  })
})
