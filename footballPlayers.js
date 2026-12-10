// Football 3v3: 6 toglogch. Zurag baihgui toglogch (photo: null) nerniihee useg-eer haragdana.
// Onoonuud ni togloomd zoriulsan oirolcoo utga (albanii bish).
export const PLAYERS = [
  { id: 'mbappe', name: 'Mbappé', full: 'Kylian Mbappé', num: 9, nat: 'FRA', pos: 'ST', spd: 97, sho: 90, pas: 81, def: 36, ovr: 91, celeb: 'ARMS CROSSED', color: '#2A4BD7', photo: require('./assets/football/mbappe.jpg') },
  { id: 'haaland', name: 'Haaland', full: 'Erling Haaland', num: 9, nat: 'NOR', pos: 'ST', spd: 88, sho: 94, pas: 66, def: 45, ovr: 90, celeb: 'ZEN MODE', color: '#6CB4EE', photo: null },
  { id: 'messi', name: 'Messi', full: 'Lionel Messi', num: 10, nat: 'ARG', pos: 'RW', spd: 80, sho: 89, pas: 93, def: 33, ovr: 89, celeb: 'ARRIBA!', color: '#75AADB', photo: require('./assets/football/messi.jpg') },
  { id: 'vini', name: 'Vinícius Jr', full: 'Vinícius Júnior', num: 7, nat: 'BRA', pos: 'LW', spd: 95, sho: 84, pas: 81, def: 29, ovr: 89, celeb: 'SAMBA!', color: '#F2C200', photo: null },
  { id: 'ronaldo', name: 'Ronaldo', full: 'Cristiano Ronaldo', num: 7, nat: 'POR', pos: 'ST', spd: 82, sho: 92, pas: 80, def: 35, ovr: 88, celeb: 'SIUUU!', color: '#D7263D', photo: require('./assets/football/ronaldo.jpg') },
  { id: 'yamal', name: 'Yamal', full: 'Lamine Yamal', num: 19, nat: 'ESP', pos: 'RW', spd: 90, sho: 80, pas: 85, def: 30, ovr: 86, celeb: '304!', color: '#A50044', photo: require('./assets/football/yamal.jpg') },
];

export const ROLES = ['FWD', 'MID', 'GK'];
export const initials = (p) => p.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
