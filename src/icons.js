const stalk =
  '<path d="M22 44 Q29 31 23 19" fill="none" stroke="#718738" stroke-width="3"/><path d="M24 39 Q9 36 11 27 Q20 26 24 39 M25 34 Q27 22 39 24 Q36 32 25 34" fill="#69964b"/>'
const petals = (n, y, c, w) =>
  Array.from(
    { length: n },
    (_, i) =>
      '<ellipse cx="24" cy="' +
      (y - 8) +
      '" rx="' +
      w +
      '" ry="8" fill="' +
      c +
      '" transform="rotate(' +
      (i * 360) / n +
      ' 24 ' +
      y +
      ')"/>',
  ).join('')
const paths = {
  bag: '<path d="M13 18 Q12 2 24 3 Q36 2 35 18" fill="none" stroke="#ecc681" stroke-width="4"/><path d="M7 15 Q24 10 41 15 L44 39 Q25 46 4 39Z" fill="#a75b2e" stroke="#ffdfa1" stroke-width="2"/><path d="M7 15 Q24 9 41 15 L40 25 Q24 35 8 25Z" fill="#d58d43" stroke="#ffdfa1" stroke-width="2"/><rect x="20" y="24" width="8" height="10" rx="2" fill="#ffe59d"/>',
  apple:
    '<path d="M24 19 L20 4" stroke="#744522" stroke-width="4"/><path d="M23 13 Q24 1 39 4 Q34 15 23 13" fill="#8da438"/><path d="M24 16 C1 4 1 34 15 43 Q20 46 24 43 C40 51 51 14 35 14 Q30 12 24 16" fill="#cc3f25"/><path d="M11 30 Q8 15 19 18 Q14 21 11 30" fill="#ffb57d"/>',
  mushroom:
    '<path d="M19 19 Q22 26 15 40 Q23 47 34 41 Q28 26 30 18" fill="#ffdfaa"/><path d="M3 25 Q8 -1 30 6 Q42 9 45 24 Q30 32 3 25" fill="#a44c26"/><path d="M10 19 Q14 7 28 9 Q17 11 10 19" fill="#efb068"/>',
  daisy:
    stalk +
    petals(12, 18, '#fffdf0', 2.7) +
    '<circle cx="24" cy="18" r="6" fill="#efb533"/>',
  poppy:
    stalk +
    petals(5, 18, '#ea4c3a', 8.5) +
    '<circle cx="24" cy="18" r="5" fill="#532936"/>',
  lavender:
    stalk +
    Array.from(
      { length: 9 },
      (_, i) =>
        '<ellipse cx="' +
        (22 + (i % 2) * 5) +
        '" cy="' +
        (6 + i * 2.35) +
        '" rx="4" ry="5" fill="' +
        (i % 2 ? '#8055ad' : '#aa83d6') +
        '"/>',
    ).join(''),
}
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
  if (art.includes(name))
    return (
      '<img class="art" alt="" src="' +
      import.meta.env.BASE_URL +
      'icons/' +
      name +
      '.webp">'
    )
  return (
    '<svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:none">' +
    paths[name] +
    '</svg>'
  )
}
