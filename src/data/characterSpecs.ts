import type {
  CharacterAnimationState,
  CharacterId,
  CharacterSpecProfile,
  FacialExpressionKey,
} from '../types/experience';

/**
 * Character asset specification derived directly from the reviewed reference
 * photographs attached by the user.
 *
 * Notice: No ID badge, lanyard, or office props are carried over into the
 * magical outdoor twilight adventure design.
 */
export const CHARACTER_SPEC_PROFILES: Record<CharacterId, CharacterSpecProfile> = {
  sreejith: {
    id: 'sreejith',
    displayName: 'Sreejith',
    referencePhotoUrl: '/api/media/characters/sreejith.png',
    photoStatus: 'reviewed',
    visualDirection:
      'Stylized modern animated feature-film proportions (~5.5–6 heads tall), warm subtle subsurface skin shading, expressive dark eyes, crisp silhouette readability against twilight lanterns.',
    likenessFeatures: [
      'Rounded-square jawline framed cleanly by a neatly trimmed full beard and mustache',
      'Thick, gently arched dark eyebrows matching the calm, warm expression in the reference',
      'Expressive dark brown eyes with bright catchlights and relaxed lower lids when smiling',
      'Balanced nose bridge and natural full lower lip suited to warm grins and subtle smirks',
    ],
    hairAndFacialHair:
      'Short, dense jet-black hair swept lightly to the left side with subtle natural volume along the front hairline; neatly sculpted full beard and connected mustache with soft fade along the cheekbones.',
    skinToneNote:
      'Warm medium-olive South Asian skin tone with subtle peach-amber warmth under twilight lantern key lighting.',
    expressionDirection:
      'Grounded, friendly, observant warmth — natural closed-mouth smile at idle, bright open laugh during stops, gentle raised brow when pointing or surprised.',
    outfitConcept:
      'Relaxed layered outdoor evening adventure outfit complementing Aswathy’s palette without matching identically: a rolled-sleeve textured field overshirt over a soft cream tee, dark tapered chinos, and trail-ready boots.',
    outfitPalette: [
      { item: 'Overshirt', description: 'Soft sage-slate cotton canvas jacket, cuffs casually rolled', hex: '#3d5259' },
      { item: 'Inner Tee', description: 'Warm ivory knit crewneck', hex: '#ede4d5' },
      { item: 'Trousers', description: 'Relaxed charcoal-navy tapered chinos', hex: '#232c3d' },
      { item: 'Boots', description: 'Matte espresso-brown lace-up walking boots', hex: '#4a372b' },
      { item: 'Accent', description: 'Muted terracotta woven bracelet echoing the reference thread', hex: '#b8423a' },
    ],
    signatureDetails: [
      'Thin crimson-red wrist thread (kalava) on the right wrist from the reference photo',
      'Minimal matte-black rounded-square smartwatch on the left wrist',
      'Subtle rolled sleeves keeping forearm silhouettes expressive during waves and points',
    ],
    targetHeightMeters: 1.74,
  },

  aswathy: {
    id: 'aswathy',
    displayName: 'Aswathy',
    referencePhotoUrl: '/api/media/characters/aswathy.png',
    photoStatus: 'reviewed',
    visualDirection:
      'Stylized modern animated feature-film proportions (~5.5 heads tall) matching Sreejith’s art direction, lively appealing eye proportions, soft natural bounce in hair and skirt silhouette during walks.',
    likenessFeatures: [
      'Warm oval face shape with soft rounded cheeks accentuated when smiling',
      'Bright, expressive dark brown eyes with warm dark lash definition and defined arched eyebrows',
      'Distinctive dimpled warmth and cheerful natural smile lines matching the reference portrait',
      'Small traditional dark-red bindi centered subtly above the brow line',
    ],
    hairAndFacialHair:
      'Dark jet-black curly/wavy hair gathered neatly in a soft half-up style at the crown with airy curls flowing freely behind the shoulders; preserve subtle flyaway volume silhouette rather than flat smooth hair.',
    skinToneNote:
      'Warm medium-golden South Asian skin tone with soft rose warmth on the cheeks for lively lantern-lit appeal.',
    expressionDirection:
      'Cheerful, bright, and expressive — warm inviting smile at idle, joyful eyes during laughs, animated open-eyed wonder on photo reveals and fireworks.',
    outfitConcept:
      'Complementary casual evening adventure outfit inspired by her signature crimson warmth: a flowing midi adventure dress/kurta silhouette layered with a cropped warm-oatmeal knit cardigan, delicate gold accents, and comfortable twilight walking flats/boots. No office lanyard or ID badge.',
    outfitPalette: [
      { item: 'Dress / Kurta', description: 'Warm berry-crimson flowing fabric with subtle embroidered neckline motif', hex: '#9e2636' },
      { item: 'Light Layer', description: 'Cozy cropped oatmeal knit shawl or cardigan for outdoor evening air', hex: '#dfd2c0' },
      { item: 'Embroidery', description: 'Subtle antique-gold & pine-leaf neckline stitch detail', hex: '#cfa05e' },
      { item: 'Footwear', description: 'Soft warm-tan ankle boots or strapped flats built for trail walking', hex: '#6e4d3a' },
    ],
    signatureDetails: [
      'Small antique-gold jhumka earrings echoing the reference photo (with subtle damped sway)',
      'Delicate thin gold chain with tiny heart pendant resting above the embroidered neckline',
      'Small square rose-gold wristwatch with warm brown leather strap on the left wrist',
      'Small understated bindi centered on forehead',
    ],
    targetHeightMeters: 1.63,
  },
};

export interface RequiredClipSpec {
  state: CharacterAnimationState;
  label: string;
  looping: boolean;
  targetDurationSec: string;
  storyUsage: string;
  defaultExpression: FacialExpressionKey;
  recommendedAliases: string[];
}

export const REQUIRED_ANIMATION_CLIPS: RequiredClipSpec[] = [
  {
    state: 'idle',
    label: 'Idle',
    looping: true,
    targetDurationSec: '2.5–4.0s',
    storyUsage: 'Calm breathing, soft weight shift, and natural blink while paused at stops.',
    defaultExpression: 'smile',
    recommendedAliases: ['Idle', 'idle', 'Standing', 'BreathIdle'],
  },
  {
    state: 'walk',
    label: 'Walking',
    looping: true,
    targetDurationSec: '1.0–1.3s',
    storyUsage: 'In-place relaxed stroll cycle; spline controller drives forward world motion.',
    defaultExpression: 'smile',
    recommendedAliases: ['Walk', 'walk', 'Walking', 'Stroll'],
  },
  {
    state: 'wave',
    label: 'Waving',
    looping: false,
    targetDurationSec: '1.8–2.6s',
    storyUsage: 'Opening lantern gate greeting and playful moments toward camera or viewer.',
    defaultExpression: 'smile',
    recommendedAliases: ['Wave', 'wave', 'Greet', 'HandWave'],
  },
  {
    state: 'lookAround',
    label: 'Looking Around',
    looping: false,
    targetDurationSec: '2.8–4.0s',
    storyUsage: 'Admiring twilight lanterns, pine trees, and floating photo cards along the trail.',
    defaultExpression: 'browRaise',
    recommendedAliases: ['LookAround', 'look_around', 'Look', 'Admire'],
  },
  {
    state: 'turnTowardPartner',
    label: 'Turning Towards Each Other',
    looping: false,
    targetDurationSec: '1.5–2.2s',
    storyUsage: 'Warm eye-contact pause facing their companion between memories.',
    defaultExpression: 'smile',
    recommendedAliases: ['TurnTowardPartner', 'turn_partner', 'TurnLook', 'LookAtFriend'],
  },
  {
    state: 'laugh',
    label: 'Laughing',
    looping: false,
    targetDurationSec: '2.0–3.2s',
    storyUsage: 'Shared candid joy reaction when recalling inside jokes and fun memory frames.',
    defaultExpression: 'laugh',
    recommendedAliases: ['Laugh', 'laugh', 'Laughing', 'Giggle'],
  },
  {
    state: 'point',
    label: 'Pointing',
    looping: false,
    targetDurationSec: '1.6–2.4s',
    storyUsage: 'Drawing attention to a newly revealed photograph card or distant sky lantern.',
    defaultExpression: 'browRaise',
    recommendedAliases: ['Point', 'point', 'Pointing', 'GesturePoint'],
  },
  {
    state: 'surprised',
    label: 'Surprised Reaction',
    looping: false,
    targetDurationSec: '1.4–2.0s',
    storyUsage: 'Delighted awe reaction right as a photo card unfolds or fireworks burst.',
    defaultExpression: 'surprised',
    recommendedAliases: ['Surprised', 'surprised', 'Surprise', 'Whoa', 'Amazed'],
  },
  {
    state: 'celebrate',
    label: 'Celebration',
    looping: true,
    targetDurationSec: '2.2–3.5s',
    storyUsage: 'Warm New Year 2027 finale cheer under the fireworks clearing.',
    defaultExpression: 'laugh',
    recommendedAliases: ['Celebrate', 'celebrate', 'Cheer', 'Happy', 'Victory'],
  },
];

export const CHARACTER_EXPORT_REQUIREMENTS = {
  format: 'Transparent RGBA PNG (1024×1536, exact 2:3 aspect)',
  compression: 'Lossless PNG with alpha channel',
  triangleBudgetPerCharacter: 2,
  fileSizeBudgetMB: 2.5,
  skeletonStandard: '2.5D yaw-billboarded sprite driven by GSAP timelines (no GLB skeleton required)',
  requiredBones: [],
  coordinateConvention: 'Bottom-center grounded pivot on ground plane (y = 0), yaw-only camera facing.',
  expectedFiles: {
    sreejith: 'private-assets/characters/sreejith.png',
    aswathy: 'private-assets/characters/aswathy.png',
  },
};
