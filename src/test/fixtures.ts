// TLE fixtures for unit tests. Every line has a valid mod-10 checksum.

// The ISS element set used as the example on Wikipedia's TLE page.
export const ISS = {
  name: 'ISS (ZARYA)',
  tleLine1: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
  tleLine2: '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537'
}

export const GEO = {
  name: 'GOES 16',
  tleLine1: '1 41866U 16071A   24100.50000000 -.00000099  00000-0  00000+0 0  9990',
  tleLine2: '2 41866   0.0150  90.1234 0001234 120.0000 240.0000  1.00271000 27001'
}

export const MOLNIYA = {
  name: 'MOLNIYA 2-10',
  tleLine1: '1 40296U 14069A   24100.50000000  .00000010  00000-0  10000-3 0  9998',
  tleLine2: '2 40296  62.8000 120.0000 7100000 270.0000  10.0000  2.00600000 70005'
}

export const GPS = {
  name: 'GPS BIIR-13 (PRN 02)',
  tleLine1: '1 28474U 04045A   24100.50000000  .00000010  00000-0  00000+0 0  9990',
  tleLine2: '2 28474  55.0000 100.0000 0100000  60.0000 300.0000  2.00560000140006'
}

export const ALL = [ISS, GEO, MOLNIYA, GPS]

export function toTleText(
  satellites: { name: string; tleLine1: string; tleLine2: string }[],
  newline = '\n'
) {
  return satellites
    .map(({ name, tleLine1, tleLine2 }) => [name, tleLine1, tleLine2].join(newline))
    .join(newline)
}
