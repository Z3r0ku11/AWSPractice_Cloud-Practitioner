import { request } from './http'

/** Saves in the account that a block is done, or that it is not. */
export const saveTick = (courseId: string, blockId: string, done: boolean) =>
  request(`/api/campus/courses/${encodeURIComponent(courseId)}/plan/blocks/${encodeURIComponent(blockId)}`, {
    method: 'PUT',
    body: { done },
  })
