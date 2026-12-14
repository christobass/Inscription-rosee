import poster from './hermon.jpg'
import event from './event'

async function image(source) {
  const img = new Image()
  img.src = source
  await img.decode()
  return img
}

export async function billet(qr, nom, prenom) {
  const [flyer, code] = await Promise.all([
    image(poster), image(qr),
    document.fonts.load('700 60px "Manrope Variable"').catch(() => [])
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  const ctx = canvas.getContext('2d')
  const top = Math.round(1080 * flyer.height / flyer.width)
  const font = size => '700 ' + size + 'px "Manrope Variable", sans-serif'
  function lines(text, size) {
    ctx.font = font(size)
    const rows = ['']
    for (const word of text.trim().split(/\s+/)) {
      const current = rows.at(-1)
      if (current && ctx.measureText(current + ' ' + word).width <= 970) {
        rows[rows.length - 1] += ' ' + word
        continue
      }
      if (current) rows.push('')
      for (const letter of word) {
        if (ctx.measureText(rows.at(-1) + letter).width > 970) rows.push('')
        rows[rows.length - 1] += letter
      }
    }
    return rows
  }
  const name = prenom + ' ' + nom.toLocaleUpperCase('fr')
  let size = 64
  while (size > 40 && lines(name, size).length > 1) size -= 2
  const rows = lines(name, size)
  const step = Math.round(size * 1.35)
  const cut = top + 152 + step * rows.length
  canvas.height = cut + 830
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1080, canvas.height)
  ctx.drawImage(flyer, 0, 0, 1080, top)
  ctx.fillStyle = '#341f2c'
  ctx.fillRect(0, top, 1080, cut - top)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function label(text, y, px, color) {
    ctx.font = font(px)
    ctx.fillStyle = color
    ctx.fillText(text, 540, y, 980)
  }
  label('Billet d’entrée', top + 64, 36, '#ffd19c')
  rows.forEach((row, i) => label(row, top + 103 + step * (i + 0.5), size, '#ffffff'))
  label(event.when, cut + 76, 42, '#923c08')
  ctx.drawImage(code, 240, cut + 108)
  label('Présentez ce QR code à l’entrée', cut + 745, 34, '#341f2c')
  return canvas.toDataURL('image/png')
}
