const paths = {
  bag: '<path d="M13 18 Q12 2 24 3 Q36 2 35 18" fill="none" stroke="#ecc681" stroke-width="4"/><path d="M7 15 Q24 10 41 15 L44 39 Q25 46 4 39Z" fill="#a75b2e" stroke="#ffdfa1" stroke-width="2"/><path d="M7 15 Q24 9 41 15 L40 25 Q24 35 8 25Z" fill="#d58d43" stroke="#ffdfa1" stroke-width="2"/><rect x="20" y="24" width="8" height="10" rx="2" fill="#ffe59d"/>',
}
const flowers = ['daisy', 'poppy', 'lavender']
const art = [
  'pie',
  'apple',
  'honey',
  'mushroom',
  'mint',
  'basket',
  'key',
  'chest',
  'cheese',
  'coins',
  'ring',
  'hat',
  'book',
  'map',
  'tea',
  'ale',
]
export function icon(name) {
  if (name === 'keepsake') name = 'coins'
  if (art.includes(name) || flowers.includes(name))
    return (
      '<img class="art" alt="" src="' +
      import.meta.env.BASE_URL +
      'icons/' +
      name +
      (flowers.includes(name) ? '.png">' : '.webp">')
    )
  return (
    '<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:none">' +
    paths[name] +
    '</svg>'
  )
}
