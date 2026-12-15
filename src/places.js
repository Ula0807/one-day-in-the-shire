// Existing outdoor landmarks, in world coordinates. Interiors have actual door events.
export const districts = [
  ['crossroads', 0, 1, 3],
  ['orchard', -8, 9, 4.4],
  ['pond', 10, 4, 5.65],
  ['garden', 12.8, -3.3, 3.2],
  ['pasture', 5.5, 7.18, 2.45],
]
export const places = [...districts.map(([id]) => id), 'study', 'tavern']
