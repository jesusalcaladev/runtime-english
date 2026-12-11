import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import { certificateQrMatrix } from './certificateQr'

export type CertificateTheme = 'pearl' | 'white' | 'dark'

export interface CertificatePdfInput {
  name: string
  level: string
  levelLabel: string
  date: string
  id: string
  verifyUrl: string
  statusLabel: string
  theme?: CertificateTheme
}

type Rgb = [number, number, number]

const PAPER: Record<CertificateTheme, { bg: Rgb; ink: Rgb; muted: Rgb; line: Rgb }> = {
  pearl: { bg: [248, 245, 238], ink: [24, 24, 22], muted: [110, 106, 98], line: [180, 174, 160] },
  white: { bg: [255, 255, 255], ink: [18, 18, 18], muted: [110, 110, 110], line: [190, 190, 190] },
  dark: { bg: [16, 16, 16], ink: [240, 240, 240], muted: [150, 150, 150], line: [70, 70, 70] },
}

const LEVEL_ACCENT: Record<string, Rgb> = {
  'A1-A2': [75, 85, 99],
  'B1-B2': [107, 95, 82],
  'C1-C2': [86, 96, 107],
}

/**
 * Vector PDF of the certificate (A4 landscape), matching the on-screen sheet:
 * framed paper, mono title, level accent, name, date, seal, ID and a real QR
 * drawn module by module.
 */
export function buildCertificatePdf(input: CertificatePdfInput): jsPDF {
  const theme = input.theme ?? 'pearl'
  const paper = PAPER[theme] ?? PAPER.pearl
  const accent = LEVEL_ACCENT[input.level] ?? [75, 85, 99]
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()

  doc.setFillColor(...paper.bg)
  doc.rect(0, 0, width, height, 'F')

  doc.setDrawColor(...paper.line)
  doc.setLineWidth(0.35)
  doc.rect(10, 10, width - 20, height - 20)
  doc.setLineWidth(0.15)
  doc.rect(13, 13, width - 26, height - 26)

  doc.setLineWidth(0.5)
  const tick = 4
  const corners: [number, number, number, number][] = [
    [10, 10, 1, 1],
    [width - 10, 10, -1, 1],
    [10, height - 10, 1, -1],
    [width - 10, height - 10, -1, -1],
  ]
  for (const [x, y, sx, sy] of corners) {
    doc.line(x, y, x + sx * tick, y)
    doc.line(x, y, x, y + sy * tick)
  }

  doc.setTextColor(...paper.ink)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setCharSpace(1.6)
  doc.text('RUNTIMEENGLISH', width / 2, 30, { align: 'center' })
  doc.setCharSpace(0)

  doc.setFontSize(7.5)
  doc.setCharSpace(1.1)
  doc.text('CERTIFICATE OF COMPLETION', width / 2, 70, { align: 'center' })
  doc.setCharSpace(0)

  doc.setFont('courier', 'normal')
  doc.setFontSize(20)
  doc.text('[ English for Programmers ]', width / 2, 88, { align: 'center' })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...accent)
  doc.setCharSpace(1)
  doc.text(`NIVEL ${input.levelLabel}`, width / 2, 96, { align: 'center' })
  doc.setCharSpace(0)

  doc.setDrawColor(...accent)
  doc.setLineWidth(0.4)
  doc.line(width / 2 - 15, 102, width / 2 + 15, 102)

  doc.setTextColor(...paper.muted)
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(9)
  doc.text('Awarded to', width / 2, 115, { align: 'center' })

  doc.setTextColor(...paper.ink)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(input.name.length > 28 ? 20 : 26)
  doc.text(input.name, width / 2, 128, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...paper.muted)
  doc.text('Technical English for Developers', width / 2, 136, { align: 'center' })

  const footerY = height - 32
  doc.setFontSize(6.8)
  doc.setCharSpace(1)
  doc.text('ISSUED ON', 28, footerY)
  doc.setCharSpace(0)
  doc.setFontSize(9)
  doc.setTextColor(...paper.ink)
  doc.text(input.date, 28, footerY + 6)

  // Seal
  const sealX = width / 2
  const sealY = footerY + 3
  doc.setDrawColor(...accent)
  doc.setLineWidth(0.3)
  doc.circle(sealX, sealY, 8)
  doc.setLineWidth(0.15)
  doc.circle(sealX, sealY, 6.6)
  doc.line(sealX - 1, sealY - 4, sealX - 4, sealY)
  doc.line(sealX - 4, sealY, sealX - 1, sealY + 4)
  doc.line(sealX + 1, sealY - 4, sealX + 4, sealY)
  doc.line(sealX + 4, sealY, sealX + 1, sealY + 4)
  doc.line(sealX + 2, sealY - 5, sealX - 2, sealY + 5)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6)
  doc.setTextColor(...paper.muted)
  doc.setCharSpace(1)
  doc.text(input.statusLabel.toUpperCase(), sealX, sealY + 12, { align: 'center' })
  doc.setCharSpace(0)

  // Certificate ID + QR
  const qrSize = 22
  const qrX = width - 28 - qrSize
  const qrY = footerY - 6
  doc.setFontSize(6.8)
  doc.setCharSpace(1)
  doc.text('CERTIFICATE ID', qrX - 4, footerY, { align: 'right' })
  doc.setCharSpace(0)
  doc.setFont('courier', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(...paper.ink)
  doc.text(input.id, qrX - 4, footerY + 6, { align: 'right' })

  const matrix = certificateQrMatrix(input.verifyUrl)
  const quiet = 2
  const modules = matrix.size + quiet * 2
  const cell = qrSize / modules
  doc.setFillColor(255, 255, 255)
  doc.rect(qrX, qrY, qrSize, qrSize, 'F')
  doc.setFillColor(0, 0, 0)
  for (let row = 0; row < matrix.size; row += 1) {
    for (let col = 0; col < matrix.size; col += 1) {
      if (!matrix.isDark(row, col)) continue
      doc.rect(qrX + (col + quiet) * cell, qrY + (row + quiet) * cell, cell, cell, 'F')
    }
  }

  return doc
}

function certificateFileName(input: { level: string; name: string }): string {
  const slug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `runtimeenglish-certificate-${input.level}${slug ? `-${slug}` : ''}.pdf`
}

/** Build the vector PDF and trigger the browser download (fallback). */
export function downloadCertificatePdf(input: CertificatePdfInput): void {
  buildCertificatePdf(input).save(certificateFileName(input))
}

/** Rasterize an inline SVG (the QR) so html2canvas can draw it. */
async function svgToPngDataUrl(svg: string, size = 640): Promise<string | null> {
  if (typeof document === 'undefined') return null
  try {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('svg load failed'))
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) return null
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, size, size)
    context.drawImage(image, 0, 0, size, size)
    URL.revokeObjectURL(url)
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

/**
 * Preferred export: rasterize the real on-screen sheet so the downloaded PDF
 * is exactly the preview the learner sees. Returns false if the capture fails
 * (then the vector fallback can run).
 */
export async function downloadCertificateFromElement(
  element: HTMLElement,
  input: { level: string; name: string },
): Promise<boolean> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready
    const width = element.offsetWidth || 1056
    // html2canvas cannot draw inline SVG: swap the QR for a rasterized image.
    const qrSvg = element.querySelector('.qr-corner svg')
    const qrPng = qrSvg ? await svgToPngDataUrl(qrSvg.outerHTML) : null
    const canvas = await html2canvas(element, {
      scale: Math.min(3, Math.max(2, 1600 / Math.max(width, 1))),
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      onclone: (cloned) => {
        if (!qrPng) return
        const holder = cloned.querySelector('.qr-corner')
        if (!holder) return
        holder.innerHTML = ''
        const image = cloned.createElement('img')
        image.src = qrPng
        image.setAttribute('style', 'display:block;width:100%;height:100%')
        holder.appendChild(image)
      },
    })
    if (!canvas.width || !canvas.height) return false

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const ratio = canvas.width / canvas.height
    let drawWidth = pageWidth
    let drawHeight = pageWidth / ratio
    if (drawHeight > pageHeight) {
      drawHeight = pageHeight
      drawWidth = pageHeight * ratio
    }
    doc.addImage(
      canvas.toDataURL('image/jpeg', 0.95),
      'JPEG',
      (pageWidth - drawWidth) / 2,
      (pageHeight - drawHeight) / 2,
      drawWidth,
      drawHeight,
    )
    doc.save(certificateFileName(input))
    return true
  } catch (error) {
    console.warn('Certificate capture failed, using the vector fallback', error)
    return false
  }
}
