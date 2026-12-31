import type { FighterId } from '../engine/types';

// =============================================================================
// UPDATE 2D.1 — POLICE STATION EPISODE 6 ("GREEN GETS A JOB") CASE & NOTICE BOARD
// Strictly grounded in Episode 6 canon. Every entry reflects real moments from
// "Green Gets a Job" with character-specific reactions from all 6 playable
// Colourites. Olo's arrest appears here strictly as a filed police report
// (zero Villain characters spawned in the exploration world).
// =============================================================================

export type PoliceCaseEntryId =
  | 'ep6_greens_career'
  | 'ep6_fireplace_paperwork'
  | 'ep6_doughnut_break'
  | 'ep6_officer_silver'
  | 'ep6_blacks_wotsits'
  | 'ep6_burglar_chase_olo'
  | 'ep6_greens_glasses';

export interface PoliceCaseBoardEntry {
  id: PoliceCaseEntryId;
  caseNumber: string;
  tag: string;
  title: string;
  status: string;
  accentColor: string;
  summary: string;
  details: readonly string[];
  characterReactions: Record<FighterId, string>;
}

export const POLICE_CASE_BOARD_TITLE = 'Precinct Case & Notice Board';
export const POLICE_CASE_BOARD_SUBTITLE = 'Civic Boulevard Station · Archived Shift & Incident Log';

export const POLICE_CASE_BOARD_ENTRIES: readonly PoliceCaseBoardEntry[] = [
  {
    id: 'ep6_greens_career',
    caseNumber: 'FILE #06-A',
    tag: 'Personnel',
    title: "Green's Short-Lived Police Career",
    status: 'RESIGNED',
    accentColor: '#16A34A',
    summary:
      "Officer Green's official police licence, uniform issue slip, and same-week resignation letter — all pinned together under a single drawing pin.",
    details: [
      'Application status: Accepted online after initial paper form was mysteriously lost at home.',
      'Uniform & badge issued at the Civic Boulevard front desk alongside standard police licence.',
      'Resignation note on file: Green resigned from the force so he could bail Black out of the holding cell.',
    ],
    characterReactions: {
      green:
        "I had a licence, a proper uniform, and everything! Then Black gets himself nicked over a pack of Wotsits and I have to hand the badge straight back.",
      blue:
        "Honestly, Green lasted longer on the force than I expected. Resigning to bail Black out is still peak Green, though.",
      black:
        "Look, nobody asked him to quit — well, alright, I might've asked him to get me out. Still funny seeing his licence pinned up like a museum exhibit.",
      orange:
        "WHOA, Green's police badge photo is STILL up here!! He looks way too proud of himself!!",
      red:
        "Green as a copper. Shortest law-enforcement career in Town Centre history.",
      white:
        "A remarkably brief tenure, even by our house's standards. At least he filed the resignation properly.",
    },
  },
  {
    id: 'ep6_fireplace_paperwork',
    caseNumber: 'FILE #06-B',
    tag: 'Admin Note',
    title: 'The Fireplace Application Form',
    status: 'RESOLVED ONLINE',
    accentColor: '#EA580C',
    summary:
      "An intake clerk's margin note beside Green's printed online confirmation explaining why no paper copy ever reached the station.",
    details: [
      "Original paper police application form was thrown straight into the fireplace at Green's House by Black.",
      'Applicant re-submitted digitally via the online portal and received formal acceptance.',
      'Desk memo: "Please stop bringing scorched envelope edges to the counter."',
    ],
    characterReactions: {
      green:
        "Black literally chucked my paper form straight into the fireplace! Thank goodness they had an online application or I'd still be sweeping soot.",
      blue:
        "Throwing someone's job application into a fireplace has to break at least three sections of the Guidelines.",
      black:
        "Hey, I was doing him a favour! Paperwork's clutter. Not my fault the council set up an online portal.",
      orange:
        "Hahaha, Black threw it in the fireplace?! No wonder the living room smelled like burnt homework that afternoon!!",
      red:
        "Have to admit, tossing Green's job form into the fire was actually pretty funny.",
      white:
        "Paperwork reduced to ash, replaced by an online confirmation within hours. Persistence, if nothing else.",
    },
  },
  {
    id: 'ep6_doughnut_break',
    caseNumber: 'FILE #06-C',
    tag: 'Break Room',
    title: 'The Doughnut Break Memo',
    status: 'ONGOING',
    accentColor: '#D97706',
    summary:
      'A grease-spotted rota notice beside an empty box of iced rings reminding new officers that waiting between call-outs requires patience.',
    details: [
      'Officers gathered around the break table eating doughnuts during a quiet afternoon shift.',
      'Logged complaint from Officer Green: loudly protesting about having to be patient while nothing was happening.',
      'Station rule: "Action arrives when it arrives. Finish your doughnut and sit tight."',
    ],
    characterReactions: {
      green:
        "All we did was sit there eating doughnuts! How is anybody supposed to be patient when you've literally just put a police uniform on?!",
      blue:
        "Classic Green — handed a free doughnut and immediately stressed out about sitting still for five minutes.",
      black:
        "Wait, they get free doughnuts in here and he STILL complained? Unbelievable.",
      orange:
        "HOLD ON — there were FREE DOUGHNUTS in this station and Green didn't bring any home?!",
      red:
        "Sitting around eating doughnuts and whining about patience. Sounds exactly like Green.",
      white:
        "Patience has never been Green's strongest quality, glazed pastries notwithstanding.",
    },
  },
  {
    id: 'ep6_officer_silver',
    caseNumber: 'FILE #06-D',
    tag: 'Duty Roster',
    title: 'Officer Silver & The Lifeguard Transfer',
    status: 'ACTIVE DUTY',
    accentColor: '#64748B',
    summary:
      "Silver's station duty card — confirming he works shifts here as a police officer alongside his many other jobs around town.",
    details: [
      'Revealed on shift as a fellow police officer partnered with Green during the precinct call-out.',
      'Career footnote on file: Silver originally wanted to become a lifeguard, but was told he was too young.',
      'Currently splits his boundless workaholic schedule between Oak Lane waffles and local precinct cover.',
    ],
    characterReactions: {
      green:
        "Still can't believe Silver's a copper too. Too young to be a lifeguard, somehow fine to chase burglars across town!",
      blue:
        "Wait — Silver is too young to be a lifeguard, yet the town handed him a police badge AND a waffle stand? Who signs off on these licences?",
      black:
        "Too young for a swimming pool, old enough to run a police shift. Makes total sense round here.",
      orange:
        "WAIT A SECOND!! Silver's a police officer AND the waffle guy?! How many jobs does he have?!",
      red:
        "Too young to be a lifeguard, so he joins the police instead. Only in this town.",
      white:
        "Rejected by the swimming pool for his age, welcomed by the constabulary. Bureaucracy works in mysterious ways.",
    },
  },
  {
    id: 'ep6_blacks_wotsits',
    caseNumber: 'CASE #06-W',
    tag: 'Shoplifting',
    title: "Black's Rainbow Mart Wotsits Fine (£300)",
    status: 'FINE PAID',
    accentColor: '#DC2626',
    summary:
      "Incident receipt for a stolen packet of Wotsits from Rainbow Mart — sparked by Bronze's £2 Wotsits advert and ending with a £300 fine.",
    details: [
      'Retailer: Rainbow Mart (Town Centre). Advertised on-air by Bronze at £2 a packet.',
      'Offence: Black walked out with the Wotsits without paying and was booked into the precinct cell.',
      'Penalty assessed: £300 fine — resulting in Green resigning from the police to bail Black out.',
    ],
    characterReactions: {
      green:
        "Two quid! Bronze's advert literally said TWO QUID for Wotsits, and Black turned it into a £300 fine and my entire job!",
      blue:
        "Three hundred pounds for a £2 packet of Wotsits. That is genuinely the worst return on investment in Colourite history.",
      black:
        "In my defence, Bronze made those Wotsits sound irresistible on that £2 advert. Three hundred quid is daylight robbery, though.",
      orange:
        "£300 FOR WOTSITS?! You could buy like... a HUNDRED AND FIFTY bags for that!!",
      red:
        "Got nicked over £2 Wotsits and racked up a £300 fine. Never let Black live that down.",
      white:
        "A one-hundred-and-fifty-fold markup for skipping the till. Truly an impressive miscalculation, Black.",
    },
  },
  {
    id: 'ep6_burglar_chase_olo',
    caseNumber: 'CASE #06-R',
    tag: 'Arrest Report',
    title: "The Burglar Chase & Olo's Arrest",
    status: 'CLOSED · PRESS COVERED',
    accentColor: '#2563EB',
    summary:
      'Official pursuit report logging Green and Silver chasing down the burglar across town, covered live outside by Bronze and Maroon.',
    details: [
      'Responding officers: Green and Silver pursued the fleeing suspect on foot through the district.',
      'Media coverage: Bronze broadcast live reports on the unfolding situation while Maroon covered local police activity.',
      'Outcome: Suspect Olo apprehended and booked into custody (case archived; suspect not held on station floor).',
    ],
    characterReactions: {
      green:
        "Me and Silver actually caught the burglar! Bronze was out there broadcasting live, Maroon was filming police coverage, and we still collared Olo!",
      blue:
        "Green and Silver chasing a burglar while Bronze and Maroon ran live coverage outside — Civic Boulevard really never stays quiet for long.",
      black:
        "Fair play, Green and Silver actually pulled off the arrest. Shame Green's career ended about five minutes later.",
      orange:
        "Green and Silver chasing Olo on the news!! Bronze was going full live reporter mode outside!!",
      red:
        "Hmph. Even I'll admit catching a thief on live broadcast wasn't terrible work.",
      white:
        "Bronze reporting, Maroon covering the precinct, and Green and Silver closing the chase. Quite the civic spectacle.",
    },
  },
  {
    id: 'ep6_greens_glasses',
    caseNumber: 'MEMO #06-G',
    tag: 'Lost & Found',
    title: "Green's New Glasses Slip",
    status: 'CLAIMED',
    accentColor: '#7C3AED',
    summary:
      "A tiny scribbled sticky note stuck to the bottom corner of the board referencing Green's new glasses.",
    details: [
      "Note reads: \"Picked up Green's new glasses before shift.\"",
      "Pencil margin doodle added later: \"Black compared them to the Joker.\"",
    ],
    characterReactions: {
      green:
        "They were normal glasses! I looked smart and professional, NOT like the Joker — Black just says anything to wind me up!",
      blue:
        "I thought Green's glasses looked sensible! Well... until Black made the Joker joke and then nobody could unsee it.",
      black:
        "Stand by every word of it. Green put those glasses on and looked two seconds away from giving a speech about society.",
      orange:
        "HAHAHA!! Oh yeah, Green's Joker glasses!! Don't let him see this sticky note or he'll crash out!!",
      red:
        "Still can't look at a pair of glasses without remembering Black roasting Green over them.",
      white:
        "An unkind comparison from Black, though I must admit the timing was impeccably delivered.",
    },
  },
];

export function getPoliceCaseBoardEntryById(
  id: PoliceCaseEntryId
): PoliceCaseBoardEntry {
  return (
    POLICE_CASE_BOARD_ENTRIES.find((entry) => entry.id === id) ??
    POLICE_CASE_BOARD_ENTRIES[0]
  );
}
