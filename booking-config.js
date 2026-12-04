/*
 * DITËT DHE ORARET E REZERVIMIT — ndryshohen vetëm këtu.
 * Studioja punon çdo ditë, 09:00–21:00. Takimet zgjasin 2–3 orë sipas modelit.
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
  // Data të veçanta në formatin YYYY-MM-DD (pushime ose ditë të mbyllura).
  closedDates: []
};
