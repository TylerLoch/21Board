// CCSD21's school years, grades 1–8, for the Calendar and Weather. Any widget may load it with
// <script src="../ccsd21.js">. One block per school year, oldest first: the first and last day, and every holiday and
// day off on the district's calendar, even those after the last day. Keep old blocks: a look back still shows their
// days off, and the tests use 2026-27. README, Calendar, has the steps to add a year. A new name needs a ccsd.<name>
// row in widgets/calendar/words.js, in all four languages.
// staffDays are Institute Days before the first day. Weather counts them as no school. The Calendar leaves them out.
// halfDays and eLearning are school days in the Calendar. Weather counts e-learning as no school, and half days as
// mornings only.
self.B21CCSD21 = [
  {
    year: '2026-27',
    source: 'CCSD21 2026–2027 Academic Calendar, amended',
    firstDay: '2026-08-19',
    lastDay: '2027-05-28',                                          // tentative: June 7 if emergency days are used
    staffDays: ['2026-08-17', '2026-08-18'],                        // Institute Days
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
  },
  {
    year: '2027-28',
    source: 'CCSD21 2027–2028 School Calendar, proposed draft of Nov 10, 2026',   // recheck when the Board approves it
    firstDay: '2027-08-18',
    lastDay: '2028-05-25',                                          // or as late as June 2 if emergency days are used
    staffDays: ['2027-08-16', '2027-08-17'],                        // Institute Days
    off: [
      { day: '2027-09-06', name: 'laborDay' },
      { day: '2027-10-11', name: 'indigenousPeoplesDay' },         // also Yom Kippur
      { day: '2027-10-22', name: 'noSchool' },                     // Institute Day
      { day: '2027-11-19', name: 'noSchool' },                     // conferences
      { from: '2027-11-22', to: '2027-11-26', name: 'fallBreak' },
      { from: '2027-12-20', to: '2027-12-31', name: 'winterBreak' },
      { day: '2028-01-03', name: 'noSchool' },                     // Institute Day
      { day: '2028-01-17', name: 'mlkDay' },
      { day: '2028-02-21', name: 'presidentsDay' },
      { from: '2028-03-27', to: '2028-03-31', name: 'springBreak' },
      { day: '2028-04-14', name: 'noSchool' },                     // Good Friday
      { day: '2028-05-29', name: 'memorialDay' },                  // after the last day
      { day: '2028-06-19', name: 'juneteenth' }
    ],
    halfDays: ['2027-09-24', '2028-02-04', '2028-05-19'],           // School Improvement Days, mornings only
    eLearning: ['2028-03-21']                                       // Primary Election Day
  }
];
