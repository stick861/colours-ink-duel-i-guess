import { FighterId } from '../engine/types';
import { getCharacterExplorationPerk } from './perks';
import {
  AreaId,
  ExplorationDiscoveryDefinition,
  ExplorationDiscoveryId,
  ExplorationSaveData,
} from './types';

/**
 * Update 2D.2 Phase 5 — Eight Environmental Discoveries.
 *
 * Design rules:
 * - Every discovery maps 1:1 to a Field Guide 'discoveries' stamp.
 * - Zero mandatory character gating: every discovery sits on ground or a
 *   standard platform reachable by all six playable characters.
 * - Narrative-only money rule: smaller discoveries only award modest £ when
 *   finding cash or coins genuinely makes narrative sense (3 of 8; the other
 *   5 award £0 — pure environmental storytelling, character voice & stamp).
 * - Black's Jail-Orb Resonance subtly highlights undiscovered discoveries
 *   within 460px; Blue's Telekinetic Reach adds +36px inspection reach.
 */
export const EXPLORATION_DISCOVERIES: Record<
  ExplorationDiscoveryId,
  ExplorationDiscoveryDefinition
> = {
  discovery_fireplace_form: {
    id: 'discovery_fireplace_form',
    title: 'Charred Application',
    subtitle: "Green's Living Room · By the Hearth",
    areaId: 'greens_living_room',
    districtTag: "Green's Living Room",
    stampId: 'discovery_fireplace_form',
    visual: 'hearth_charred_form',
    accentColor: '#B45309',
    x: 1320,
    y: 0,
    range: 96,
    maxVerticalDelta: 88,
    promptText: 'Inspect Charred Paper',
    rewardPounds: 0,
    worldFlag: 'discovery_fireplace_form_logged',
    loreHeading: 'Singed Police Cadet Application — Page 1 of 3',
    loreBody:
      "Half-curled beside the living-room hearthstone lies Green's painstakingly filled-in Police Cadet form. The top corners are crisp with soot, and someone has scribbled \"NICE TRY\" across the reference box in neat black biro.",
    characterRemarks: {
      green:
        "I spent three hours filling in my neatest handwriting and Black dropped it straight into the grate. Unbelievable.",
      blue:
        "Honestly, it's impressive how cleanly only the signature line survived. Should probably frame it for him.",
      black:
        "Look, it was an accident. Mostly. Alright, fifty-fifty — the draft caught it.",
      white:
        "Filing a civic application with soot stains is bold, even for Green.",
      orange:
        "Ooh, smells like bonfire night! Wait — is this why Green kept glaring at Black over breakfast?",
      red:
        "Hahaha! Classic Black. Can't believe Green actually tried to join the force after last Tuesday.",
    },
  },

  discovery_garage_sketches: {
    id: 'discovery_garage_sketches',
    title: 'Garage Blueprints',
    subtitle: "Green's Garage · Behind the Toolbox",
    areaId: 'greens_garage',
    districtTag: "Green's Garage",
    stampId: 'discovery_garage_sketches',
    visual: 'garage_blueprints',
    accentColor: '#0F766E',
    x: 1445,
    y: 0,
    range: 96,
    maxVerticalDelta: 88,
    promptText: 'Inspect Garage Blueprints',
    rewardPounds: 5,
    rewardReason: 'Found a forgotten £5 note tucked under the blueprint tray',
    worldFlag: 'discovery_garage_sketches_logged',
    loreHeading: 'Rolled Chalk Schematics & Forgotten Spare Change',
    loreBody:
      "Tucked behind the red steel toolbox are half-finished contraption blueprints — mostly labelled \"AUTO-WAFFLE LAUNCHER v2 (DO NOT TELL OLIVE)\" — alongside a folded £5 note stuck underneath a rusty spanner.",
    characterRemarks: {
      green:
        "Right, that's where my emergency fiver went! And nobody mention the waffle launcher to Olive, alright?",
      blue:
        "The gear ratios are actually pretty clever, though the spring tension would definitely launch breakfast through the ceiling.",
      black:
        "Five quid and proof that Green's been building kitchen artillery in secret. Best trip to the garage all week.",
      white:
        "Crude engineering, questionable wiring, and five pounds left completely unguarded. Typical housemates.",
      orange:
        "Wait, an auto-waffle launcher?! Tell me we're finishing version three this weekend!",
      red:
        "Ooh, free fiver! Finders keepers — Green won't even notice till rent day.",
    },
  },

  discovery_detention_tally: {
    id: 'discovery_detention_tally',
    title: 'Detention Wall Tally',
    subtitle: 'Detention Room · Back Wall Plaster',
    areaId: 'classroom_detention',
    districtTag: 'Detention Room',
    stampId: 'discovery_detention_tally',
    visual: 'detention_wall_tally',
    accentColor: '#475569',
    x: 850,
    y: 0,
    range: 96,
    maxVerticalDelta: 88,
    promptText: 'Inspect Wall Tallies',
    rewardPounds: 0,
    worldFlag: 'discovery_detention_tally_logged',
    loreHeading: 'Fourteen Neat Chalk Groups on the Back Wall',
    loreBody:
      'Low along the pale plaster sit row after row of faint chalk tallies in different colours — thirty-seven in fiery red, twelve in jet black, four in bright orange, and one tiny, furious green mark with "FRAMED!!" written underneath.',
    characterRemarks: {
      green:
        "That single green mark was a complete miscarriage of justice and everyone in Year 10 knows it.",
      blue:
        "Not a single blue mark on the entire wall. I'd like that officially entered into the record.",
      black:
        "Only twelve? Could've sworn I hit fifteen before half-term. Must've run out of chalk.",
      white:
        "Thirty-seven sessions for Red alone. Frankly, the school should have charged him rent for that desk.",
      orange:
        "Hey, two of mine were just for laughing too loud at the fire-drill pigeon!",
      red:
        "Thirty-seven and counting, baby! That's a school record — don't let anyone smudge it.",
    },
  },

  discovery_lab_chalkboard: {
    id: 'discovery_lab_chalkboard',
    title: 'Lab Equation Notes',
    subtitle: "Turquoise's Lab · Upper East Catwalk",
    areaId: 'turquoises_lab',
    districtTag: "Turquoise's Lab",
    stampId: 'discovery_lab_chalkboard',
    visual: 'lab_equation_board',
    accentColor: '#0E7490',
    x: 1320,
    y: -194,
    range: 96,
    maxVerticalDelta: 96,
    promptText: 'Inspect Equation Board',
    rewardPounds: 0,
    worldFlag: 'discovery_lab_chalkboard_logged',
    loreHeading: "Turquoise's Catwalk Frequency Board",
    loreBody:
      'Crammed across a small slate board bolted to the upper catwalk rail are colour-frequency wave diagrams, three overlapping tea-mug rings, and an underlined margin note: "NOTE — DO NOT CALIBRATE ON A TUESDAY WITHOUT EARPLUGS."',
    characterRemarks: {
      green:
        "Half of this looks like maths and the other half looks like a recipe for exploding kettles.",
      blue:
        "Look at those harmonic curves — Turquoise actually mapped every Colourite resonance band by hand.",
      black:
        "Three tea rings right over the safety margin. Honestly, I respect the commitment.",
      white:
        "Fascinating frequency attenuation notes. Turquoise hides her best calculations where nobody bothers climbing.",
      orange:
        "Ooh, squiggly rainbow graphs! Wait — why is 'TUESDAY' underlined four times?",
      red:
        "Yeah, nope. The word 'Tuesday' in Turquoise's handwriting is my cue to step quietly off the catwalk.",
    },
  },

  discovery_grotto_carving: {
    id: 'discovery_grotto_carving',
    title: 'Hollow Grotto Carving',
    subtitle: 'Forest Hollow Grotto · East Root Shelf',
    areaId: 'forest_hollow_grotto',
    districtTag: 'Hollow Grotto',
    stampId: 'discovery_grotto_carving',
    visual: 'grotto_stone_carving',
    accentColor: '#166534',
    x: 1285,
    y: -176,
    range: 96,
    maxVerticalDelta: 96,
    promptText: 'Inspect Stone Carving',
    rewardPounds: 0,
    worldFlag: 'discovery_grotto_carving_logged',
    loreHeading: 'Moss-Sheltered Trail Compass Emblem',
    loreBody:
      'Tucked neatly under a curtain of damp fern moss on the eastern root shelf is an old eight-point compass rose chiselled into pale limestone, pointing cleanly toward the Deep Woods chimney shortcut.',
    characterRemarks: {
      green:
        "Proper old-school trail craft, that. Somebody wanted lost ramblers to spot the high way out.",
      blue:
        "The chisel lines are still crisp under the moss — must be decades older than the timber bridges.",
      black:
        "Quiet spot up here. If I ever need somewhere nobody can ask me to do the washing-up, I'm coming straight back.",
      white:
        "A deliberate waypoint marker for the upper chimney exit. Practical, understated, and still legible.",
      orange:
        "Whoa, secret woodland compass! Feels like we just stumbled onto a proper treasure map clue!",
      red:
        "Cool carving, zero loot. Still, climbing up here beats slogging through wet creek mud.",
    },
  },

  discovery_ridge_viewfinder: {
    id: 'discovery_ridge_viewfinder',
    title: 'Ridge Horizon View',
    subtitle: 'Pine Ridge Trail · East Crag Outcrop',
    areaId: 'forest_pine_ridge',
    districtTag: 'Pine Ridge',
    stampId: 'discovery_ridge_viewfinder',
    visual: 'ridge_lookout_viewfinder',
    accentColor: '#0369A1',
    x: 2840,
    y: -344,
    range: 96,
    maxVerticalDelta: 96,
    promptText: 'Look Through Viewfinder',
    rewardPounds: 4,
    rewardReason: 'Picked up £4 in dropped coins beside the lookout post',
    worldFlag: 'discovery_ridge_viewfinder_logged',
    loreHeading: 'Brass Lookout Scope & Skyline Panorama',
    loreBody:
      'Through the scratched brass twin-lens scope you can trace the entire valley: the forest canopy sloping down into Town Centre, Rainbow Mart’s striped awning, and the distant rooftops of Downtown. Four pounds in glinting coins have slipped into the timber base.',
    characterRemarks: {
      green:
        "Blimey, you can practically see our chimney from up here — and four quid left sitting in the coin tray!",
      blue:
        "You can follow the whole Route 16 road from the trees right into Downtown. Clear day, too.",
      black:
        "Great view, cool breeze, and four pounds for the trouble of climbing a cliff. Solid trade.",
      white:
        "Complete sightline across every district in town. An ideal vantage point — and free change beside the tripod.",
      orange:
        "Whoa!! Look how tiny Rainbow Mart looks from up here! Hey, shiny coins by the post too!",
      red:
        "Ha! You can even spot the Police Station roof from here. Good to know where Silver's parked.",
    },
  },

  discovery_market_billboard: {
    id: 'discovery_market_billboard',
    title: 'Vintage Wotsits Poster',
    subtitle: 'Downtown Market Lane · Upper Noodle Awning',
    areaId: 'downtown_market_lane',
    districtTag: 'Market Lane',
    stampId: 'discovery_market_billboard',
    visual: 'vintage_wotsits_poster',
    accentColor: '#EA580C',
    x: 1240,
    y: -168,
    range: 96,
    maxVerticalDelta: 96,
    promptText: 'Inspect Vintage Poster',
    rewardPounds: 0,
    worldFlag: 'discovery_market_billboard_logged',
    loreHeading: 'Original Hand-Drawn "£2.00 WOTSITS!" Flyer',
    loreBody:
      'Pasted high above the steam of the noodle awning is an early, sun-faded promotional poster covered in hand-drawn starbursts: "CHEESY! CRUNCHY! STILL ONLY £2.00 — APPROVED BY BRONZE (PROBABLY)."',
    characterRemarks: {
      green:
        "Honest to goodness, those £2 Wotsits posters have survived three winters better than our garden fence.",
      blue:
        "Look at the marker pen shading on the starbursts — Bronze genuinely put more effort into this than most school projects.",
      black:
        "You have to admire the price stability. Everything else in town went up except those crisps.",
      white:
        "Remarkable adhesive quality. Also, 'approved (probably)' is hardly legally binding advertising copy.",
      orange:
        "No way, an original classic poster!! Now I really fancy a grab bag of Wotsits.",
      red:
        "Two quid then, two quid now. Honestly the only fair deal left in Downtown.",
    },
  },

  discovery_rooftop_antenna: {
    id: 'discovery_rooftop_antenna',
    title: 'Rooftop Broadcast Log',
    subtitle: 'Downtown Rooftops · Skylight Crown Deck',
    areaId: 'downtown_rooftops',
    districtTag: 'Downtown Rooftops',
    stampId: 'discovery_rooftop_antenna',
    visual: 'rooftop_broadcast_aerial',
    accentColor: '#9F1239',
    x: 1260,
    y: -228,
    range: 96,
    maxVerticalDelta: 96,
    promptText: 'Inspect Broadcast Log',
    rewardPounds: 5,
    rewardReason: 'Claimed a £5 unclaimed rooftop crew tea chit clipped to the log',
    worldFlag: 'discovery_rooftop_antenna_logged',
    loreHeading: "Maroon's Grumpy Channel 6 Field Notes",
    loreBody:
      'Clipped to the brushed-steel broadcast aerial is a weatherproof clipboard scrawled with news-desk complaints ("14:05 — PIGEON ON DISH AGAIN; 14:20 — WHO UNPLUGGED THE AUTOCUE?") and a crisp £5 petty-cash tea voucher stamped "USE BY FRIDAY".',
    characterRemarks: {
      green:
        "Maroon's handwriting gets angrier with every line. Still, can't say no to a fiver tea voucher.",
      blue:
        "Poor guy's been fighting rooftop pigeons all week just to keep the local bulletin on air.",
      black:
        "If Maroon leaves a five-pound voucher flapping on a roof aerial, that's basically a public giveaway.",
      white:
        "Sloppy field security on broadcast hardware — though his complaint about the pigeons is entirely justified.",
      orange:
        "Haha, 'pigeon on dish again'! Bet Maroon was fuming up here! Oh nice, a five-pound voucher!",
      red:
        "A rooftop pigeon ruined Maroon's broadcast AND I pocket five quid? Today just keeps getting better.",
    },
  },
};

export const ALL_EXPLORATION_DISCOVERIES: readonly ExplorationDiscoveryDefinition[] =
  Object.values(EXPLORATION_DISCOVERIES);

export function getExplorationDiscoveryById(
  id: ExplorationDiscoveryId
): ExplorationDiscoveryDefinition {
  return EXPLORATION_DISCOVERIES[id];
}

export function getAreaExplorationDiscoveries(
  areaId: AreaId
): readonly ExplorationDiscoveryDefinition[] {
  return ALL_EXPLORATION_DISCOVERIES.filter((d) => d.areaId === areaId);
}

export function isDiscoveryFound(
  save: ExplorationSaveData,
  id: ExplorationDiscoveryId
): boolean {
  return save.discoveredSecretIds.includes(id);
}

/**
 * Effective horizontal interaction range for a discovery.
 * Baseline is 96px for all 6 characters; Blue's Telekinetic Reach adds his
 * existing +36px non-exit interactable bonus without gating anyone else.
 */
export function getEffectiveDiscoveryInteractRange(
  fighterId: FighterId,
  def: Pick<ExplorationDiscoveryDefinition, 'range'>
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return def.range + perk.interactableRangeBonusPx;
}

/**
 * Returns true if Black's Jail-Orb Resonance senses this undiscovered discovery.
 */
export function isDiscoveryResonatingForPlayer(
  fighterId: FighterId,
  playerX: number,
  playerY: number,
  def: ExplorationDiscoveryDefinition,
  discoveredSecretIds: readonly string[]
): boolean {
  const perk = getCharacterExplorationPerk(fighterId);
  if (perk.orbResonanceRangePx <= 0) return false;
  if (discoveredSecretIds.includes(def.id)) return false;
  const dx = def.x - playerX;
  const dy = (def.y - playerY) * 0.65;
  return Math.hypot(dx, dy) <= perk.orbResonanceRangePx;
}

export function countBlackDiscoveryResonanceTargets(
  fighterId: FighterId,
  areaId: AreaId,
  playerX: number,
  playerY: number,
  discoveredSecretIds: readonly string[]
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  if (perk.orbResonanceRangePx <= 0) return 0;
  let count = 0;
  for (const def of ALL_EXPLORATION_DISCOVERIES) {
    if (def.areaId !== areaId) continue;
    if (
      isDiscoveryResonatingForPlayer(
        fighterId,
        playerX,
        playerY,
        def,
        discoveredSecretIds
      )
    ) {
      count += 1;
    }
  }
  return count;
}
