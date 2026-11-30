// CCSD21's school years, for the Calendar's CCSD21 dates: grades 1–8. The first and last day, and every holiday and
// day off on the district's Academic Calendar, even those after the last day. One block per school year, oldest
// first. Keep old blocks: a look back still shows their days off, and the tests use 2026-27.
// To add a year: copy the last block below itself, change it from the district's calendar, and run
// node tools/ccsd21.js. A new name needs a ccsd.<name> row in words.js, in all four languages.
// Leave out staff-only days before the first day. halfDays and eLearning are school days: the Calendar doesn't show
// them yet, and they're here so Weather can share this file later.
self.B21CCSD21 = [
  {
    year: '2026-27',
    source: 'CCSD21 2026–2027 Academic Calendar, amended',
    firstDay: '2026-08-19',
    lastDay: '2027-05-28',                                          // tentative: June 7 if emergency days are used
    off: [
      { day: '2026-09-07', name: 'laborDay' },
      { day: '2026-09-21', name: 'yomKippur' },
      { day: '2026-10-12', name: 'indigenousPeoplesDay' },
      { day: '2026-10-28', name: 'noSchool' },                     // Institute Day
      { day: '2026-11-03', name: 'electionDay' },
      { from: '2026-11-23', to: '2026-11-27', name: 'fallBreak' },  // conferences, then Thanksgiving
      { from: '2026-12-21', to: '2027-01-01', name: 'winterBreak' },
      { day: '2027-01-04', name: 'noSchool' },                     // Institute Day
      { day: '2027-01-18', name: 'mlkDay' },
      { day: '2027-02-15', name: 'presidentsDay' },
      { from: '2027-03-22', to: '2027-03-26', name: 'springBreak' },
      { day: '2027-05-07', name: 'noSchool' },                     // Non-Attendance Day
      { day: '2027-05-31', name: 'memorialDay' },                  // after the tentative last day
      { day: '2027-06-18', name: 'juneteenth' }                    // observed
    ],
    halfDays: ['2026-09-30', '2027-02-18', '2027-05-20'],           // School Improvement Days, mornings only
    eLearning: ['2027-04-06']                                       // Election Day
  }
];
