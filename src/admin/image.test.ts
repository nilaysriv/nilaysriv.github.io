import { expect, test } from 'vitest'
import { imageKind } from './image'

test('recognises GIF, HEIC (even without a MIME type) and other images', () => {
  expect(imageKind({ name: 'a.gif', type: 'image/gif' })).toBe('gif')
  expect(imageKind({ name: 'IMG_1.HEIC', type: '' })).toBe('heic')
  expect(imageKind({ name: 'x', type: 'image/heif' })).toBe('heic')
  expect(imageKind({ name: 'a.png', type: 'image/png' })).toBe('image')
  expect(imageKind({ name: 'notes.txt', type: 'text/plain' })).toBeNull()
})
