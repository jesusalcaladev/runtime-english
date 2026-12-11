// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { buildCertificatePdf, type CertificatePdfInput } from './certificatePdf'

const base: CertificatePdfInput = {
  name: 'Ana Dev',
  level: 'A1-A2',
  levelLabel: 'A1-A2',
  date: '10 de enero de 2026',
  id: 'TEST-A1A2',
  verifyUrl: 'https://example.com/verify.html?id=TEST-A1A2',
  statusLabel: 'Emitido',
}

function headerOf(doc: ReturnType<typeof buildCertificatePdf>): string {
  const output = doc.output('arraybuffer') as ArrayBuffer
  return new TextDecoder().decode(new Uint8Array(output.slice(0, 5)))
}

describe('certificate PDF', () => {
  it('builds a real PDF document', () => {
    const doc = buildCertificatePdf(base)
    const output = doc.output('arraybuffer') as ArrayBuffer
    expect(output.byteLength).toBeGreaterThan(2_000)
    expect(headerOf(doc)).toBe('%PDF-')
  })

  it('handles accented names and the dark edition', () => {
    const doc = buildCertificatePdf({ ...base, name: 'Jesús Alcálá (ñandú)', theme: 'dark' })
    expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(2_000)
  })
})
