import { describe, expect, it } from 'vitest'

describe('Test environment', () => {
  it('provides a document object', () => {
    expect(document).toBeDefined()
  })
})
