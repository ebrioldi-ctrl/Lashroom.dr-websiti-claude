/*
 * DITËT DHE ORARET E REZERVIMIT — ndryshohen vetëm këtu.
 * Studioja punon çdo ditë, 09:00–21:00. Zgjatja e qerpikëve kërkon 2–3 orë sipas modelit.
 * workingDays përcakton ditët e punës; hiqni nga lista ditët e mbyllura.
 * workingHours përcakton hapjen dhe mbylljen në formatin 24-orësh "HH:mm".
 * Për siguri, çdo fillim lë hapësirë për kohëzgjatjen maksimale (3 orë),
 * ndaj fillimi i fundit është 18:00. Studioja konfirmon kohëzgjatjen e saktë.
 * startTimeStepMinutes është vetëm hapi i zgjedhjes së fillimit (30 minuta),
 * jo kohëzgjatja e takimit. Këto janë kërkesa, jo vende të lira në kohë reale.
 */
window.LASHROOM_BOOKING = {
  timeZone: 'Europe/Tirane',
  workingHours: {
    opensAt: '09:00',
    closesAt: '21:00' // Mbyllja e studios; takimet fillojnë përpara kësaj ore.
  },
  workingDays: [
    'monday',    // E hënë
    'tuesday',   // E martë
    'wednesday', // E mërkurë
    'thursday',  // E enjte
    'friday',    // E premte
    'saturday',  // E shtunë
    'sunday'     // E diel
  ],
  appointmentDurationMinutes: { min: 120, max: 180 },
  startTimeStepMinutes: 30,
  // MODELET, DENDËSITË DHE ÇMIMET — mirëmbahen këtu; të gjitha çmimet janë në lekë.
  // Për modelet e qerpikëve, çmimi varet nga dendësia e zgjedhur.
  serviceCatalog: {
    densities: [
      { id: 'classic', label: 'Classic', price: 2500 },
      { id: '2-3d', label: '2-3D', price: 3500 },
      { id: 'volume', label: 'Volume', price: 4500 }
    ],
    services: [
      { id: 'cat-eye', label: 'Cat eye', densities: ['classic', '2-3d', 'volume'] },
      { id: 'open-eye', label: 'Open eye', densities: ['classic', '2-3d', 'volume'] },
      { id: 'wispy', label: 'Wispy', densities: ['classic', '2-3d', 'volume'] },
      { id: 'foxy-eye', label: 'Foxy eye', densities: ['2-3d', 'volume'] },
      { id: 'anime-lashes', label: 'Anime lashes', densities: ['2-3d', 'volume'] },
      { id: 'lashlift', label: 'Lashlift', price: 2000 },
      { id: 'brow-lamination', label: 'Brow lamination', price: 2000 },
      { id: 'brow-shape-tint', label: 'Heqje vetulle dhe bojë', price: 700 },
      // Çmimi i këtij shërbimi ekzistues nuk është përcaktuar ende.
      { id: 'refill-care', label: 'Refill & Care', price: null }
    ]
  },
  // Data të veçanta në formatin YYYY-MM-DD (pushime ose ditë të mbyllura).
  closedDates: []
};
