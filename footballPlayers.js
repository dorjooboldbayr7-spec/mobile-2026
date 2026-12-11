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

// ---- Pack-aas neegdeh nemelt toglogchid (zuraggui: nerniihee useg) ----
export const EXTRA = [
  { id: 'rodri', name: 'Rodri', full: 'Rodri', num: 16, nat: 'ESP', pos: 'CDM', spd: 66, sho: 78, pas: 88, def: 87, ovr: 90, celeb: 'CALM', color: '#6CABDD', photo: null },
  { id: 'vandijk', name: 'Van Dijk', full: 'Virgil van Dijk', num: 4, nat: 'NED', pos: 'CB', spd: 78, sho: 60, pas: 72, def: 92, ovr: 89, celeb: 'THE WALL', color: '#C8102E', photo: null },
  { id: 'courtois', name: 'Courtois', full: 'Thibaut Courtois', num: 1, nat: 'BEL', pos: 'GK', spd: 50, sho: 30, pas: 60, def: 95, ovr: 89, celeb: 'SAFE HANDS', color: '#FEBE10', photo: null },
  { id: 'salah', name: 'Salah', full: 'Mohamed Salah', num: 11, nat: 'EGY', pos: 'RW', spd: 90, sho: 88, pas: 84, def: 40, ovr: 89, celeb: 'PHARAOH', color: '#C8102E', photo: null },
  { id: 'kane', name: 'Kane', full: 'Harry Kane', num: 9, nat: 'ENG', pos: 'ST', spd: 70, sho: 93, pas: 84, def: 45, ovr: 89, celeb: 'HURRICANE', color: '#DC052D', photo: null },
  { id: 'debruyne', name: 'De Bruyne', full: 'Kevin De Bruyne', num: 17, nat: 'BEL', pos: 'CM', spd: 70, sho: 86, pas: 94, def: 62, ovr: 89, celeb: 'MAESTRO', color: '#6CABDD', photo: null },
  { id: 'bellingham', name: 'Bellingham', full: 'Jude Bellingham', num: 5, nat: 'ENG', pos: 'CAM', spd: 82, sho: 85, pas: 86, def: 70, ovr: 88, celeb: 'HEY JUDE', color: '#FEBE10', photo: null },
  { id: 'musiala', name: 'Musiala', full: 'Jamal Musiala', num: 42, nat: 'GER', pos: 'CAM', spd: 85, sho: 82, pas: 85, def: 55, ovr: 87, celeb: 'BAMBI', color: '#DC052D', photo: null },
  { id: 'neymar', name: 'Neymar', full: 'Neymar Jr', num: 10, nat: 'BRA', pos: 'LW', spd: 86, sho: 84, pas: 87, def: 35, ovr: 87, celeb: 'SKILLS', color: '#FFDF00', photo: null },
  { id: 'son', name: 'Son', full: 'Son Heung-min', num: 7, nat: 'KOR', pos: 'LW', spd: 87, sho: 87, pas: 80, def: 42, ovr: 86, celeb: 'CAMERA', color: '#132257', photo: null },
  { id: 'saka', name: 'Saka', full: 'Bukayo Saka', num: 7, nat: 'ENG', pos: 'RW', spd: 87, sho: 82, pas: 83, def: 55, ovr: 86, celeb: 'STARBOY', color: '#EF0107', photo: null },
  { id: 'pedri', name: 'Pedri', full: 'Pedri', num: 8, nat: 'ESP', pos: 'CM', spd: 78, sho: 74, pas: 89, def: 68, ovr: 86, celeb: 'MAGIC', color: '#A50044', photo: null },
];
export const ALL_PLAYERS = [...PLAYERS, ...EXTRA];
export const STARTERS = PLAYERS.map((p) => p.id);
export const rarityOf = (p) => (p.ovr >= 90 ? 'icon' : p.ovr >= 88 ? 'rare' : 'gold');
export const RARITY = {
  icon: { label: 'ICON', grad: ['#F4E3FF', '#B78BFF', '#5B2FB0'], text: '#1C0B3A' },
  rare: { label: 'RARE', grad: ['#FFF2C4', '#F2C14A', '#9A6B12'], text: '#2A1E05' },
  gold: { label: 'GOLD', grad: ['#F2DFA0', '#CFA44A', '#8A6420'], text: '#2A1E05' },
};
