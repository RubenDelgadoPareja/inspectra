/** @jest-environment node */
import { NextRequest } from 'next/server'
import { proxy } from './proxy'

const request = (init: { method?: string; cookie?: string } = {}) =>
  new NextRequest('http://localhost:3000/dashboard', {
    method: init.method,
    headers: init.cookie ? { cookie: init.cookie } : {},
  })

describe('proxy', () => {
  it('sends visitors without a session to the login page', () => {
    expect(proxy(request()).headers.get('location')).toBe('http://localhost:3000/login')
  })

  it('lets requests with a session cookie through', () => {
    const response = proxy(request({ cookie: 'inspectra_session=x' }))
    expect(response.headers.get('location')).toBeNull()
  })

  it('leaves Server Actions to check the session themselves', () => {
    expect(proxy(request({ method: 'POST' })).headers.get('location')).toBeNull()
  })
})
