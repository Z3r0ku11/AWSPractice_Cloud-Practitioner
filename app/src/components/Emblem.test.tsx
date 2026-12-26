import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { certifications } from '../certifications'
import { isLocalCopy } from '../courses/config'
import { outlines } from '../courses/outlines'
import Emblem from './Emblem'

describe('emblem', () => {
  it('every certification and course has an emblem', () => {
    for (const id of [...certifications.map((c) => c.id), ...outlines.map((o) => o.courseId)]) {
      const { container, unmount } = render(<Emblem id={id} />)
      expect(container.querySelector('svg')).toBeInTheDocument()
      unmount()
    }
  })

  it('the official logo replaces it only once it loads', () => {
    const { container } = render(<Emblem id="pmp-201" />)
    const img = container.querySelector('img')!
    expect(img).not.toBeVisible()
    fireEvent.load(img)
    expect(img).toBeVisible()
    expect(container.querySelector('svg')).toBeNull()
  })

  it('without the official logo the emblem stays', () => {
    const { container } = render(<Emblem id="pmp-201" />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('the published site never asks for official logos', () => {
    expect(isLocalCopy('localhost')).toBe(true)
    expect(isLocalCopy('127.0.0.1')).toBe(true)
    expect(isLocalCopy('d30flk7k96ucdd.cloudfront.net')).toBe(false)
  })
})
