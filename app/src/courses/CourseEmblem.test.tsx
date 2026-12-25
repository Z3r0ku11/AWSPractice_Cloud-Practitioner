import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { isLocalCopy } from './config'
import CourseEmblem from './CourseEmblem'
import { outlines } from './outlines'

describe('course emblem', () => {
  it('every course has its own emblem', () => {
    for (const { courseId } of outlines) {
      const { container, unmount } = render(<CourseEmblem courseId={courseId} />)
      expect(container.querySelector('svg')).toBeInTheDocument()
      unmount()
    }
  })

  it('the official logo replaces it only once it loads', () => {
    const { container } = render(<CourseEmblem courseId="pmp-201" />)
    const img = container.querySelector('img')!
    expect(img).not.toBeVisible()
    fireEvent.load(img)
    expect(img).toBeVisible()
    expect(container.querySelector('svg')).toBeNull()
  })

  it('without the official logo the emblem stays', () => {
    const { container } = render(<CourseEmblem courseId="pmp-201" />)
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
