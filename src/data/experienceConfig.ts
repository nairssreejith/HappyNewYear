import type { ExperienceConfig } from '../types/experience';

/**
 * Single data-driven configuration for "A Little Journey Into 2027".
 *
 * Replace `photo.src` and `soundtrack.url` with real hosted paths
 * once exported assets are placed inside `/public/assets/...`.
 * Sreejith and Aswathy use the exact approved transparent 2.5D cartoon sprites
 * stored in `private-assets/characters/sreejith.png` and `aswathy.png`
 * and served exclusively via auth-protected `/api/media/characters/*`.
 */
export const EXPERIENCE_CONFIG: ExperienceConfig = {
  meta: {
    title: 'A Little Journey Into 2027',
    subtitle: 'A quiet lantern walk into a new year',
    creator: 'Sreejith',
    recipient: 'Aswathy',
    targetYear: 2027,
    dedication: 'Created by Sreejith for Aswathy',
  },

  // Smooth S-curve trail moving gently into the horizon (-Z forward)
  pathWaypoints: [
    [0, 0, 14],
    [-2.4, 0, 7],
    [1.8, 0, 0],
    [3.6, 0, -8],
    [-0.6, 0, -16],
    [-3.2, 0, -24],
    [0.8, 0, -32],
    [0, 0, -42],
  ],

  journeyDurationSeconds: 68,
  lanternCount: 16,

  cameras: {
    establishing: {
      position: [5.5, 4.2, 22],
      target: [0, 1.3, 4],
      fov: 42,
    },
    tracking: {
      position: [0, 3.2, 7.5],
      target: [0, 1.3, -2],
      fov: 44,
    },
    overview: {
      position: [18, 22, 16],
      target: [0, 0, -14],
      fov: 40,
    },
  },

  characters: {
    sreejith: {
      id: 'sreejith',
      displayName: 'Sreejith',
      roleLabel: 'Companion Lead',
      referencePhotoUrl: '/api/media/characters/sreejith.png',
      modelUrl: '/api/media/characters/sreejith.png',
      runtimePath: '/api/media/characters/sreejith.png',
      expectedPath: 'private-assets/characters/sreejith.png',
      laneOffset: -0.68,
      scale: 1,
      targetHeightMeters: 1.74,
      headingOffsetRad: 0,
      markerColor: '#f0b35e',
      clipMap: {
        idle: ['Idle', 'idle', 'Standing', 'BreathIdle'],
        walk: ['Walk', 'walk', 'Walking', 'Stroll'],
        wave: ['Wave', 'wave', 'Greet', 'HandWave'],
        lookAround: ['LookAround', 'look_around', 'Look', 'Admire'],
        turnTowardPartner: ['TurnTowardPartner', 'turn_partner', 'TurnLook', 'LookAtFriend'],
        laugh: ['Laugh', 'laugh', 'Laughing', 'Giggle'],
        point: ['Point', 'point', 'Pointing', 'GesturePoint'],
        surprised: ['Surprised', 'surprised', 'Surprise', 'Whoa', 'Amazed'],
        celebrate: ['Celebrate', 'celebrate', 'Cheer', 'Happy', 'Victory'],
      },
      morphMap: {
        smile: ['smile', 'mouthSmile', 'happy', 'joy'],
        laugh: ['laugh', 'mouthOpenSmile', 'joy_wide'],
        surprised: ['surprised', 'jawOpen', 'eyeWide', 'o_mouth'],
        blink: ['blink', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyesClosed'],
        browRaise: ['browInnerUp', 'browUp', 'eyebrowRaise'],
      },
    },
    aswathy: {
      id: 'aswathy',
      displayName: 'Aswathy',
      roleLabel: 'Journey Guest',
      referencePhotoUrl: '/api/media/characters/aswathy.png',
      modelUrl: '/api/media/characters/aswathy.png',
      runtimePath: '/api/media/characters/aswathy.png',
      expectedPath: 'private-assets/characters/aswathy.png',
      laneOffset: 0.68,
      scale: 1,
      targetHeightMeters: 1.63,
      headingOffsetRad: 0,
      markerColor: '#e2a39b',
      clipMap: {
        idle: ['Idle', 'idle', 'Standing', 'BreathIdle'],
        walk: ['Walk', 'walk', 'Walking', 'Stroll'],
        wave: ['Wave', 'wave', 'Greet', 'HandWave'],
        lookAround: ['LookAround', 'look_around', 'Look', 'Admire'],
        turnTowardPartner: ['TurnTowardPartner', 'turn_partner', 'TurnLook', 'LookAtFriend'],
        laugh: ['Laugh', 'laugh', 'Laughing', 'Giggle'],
        point: ['Point', 'point', 'Pointing', 'GesturePoint'],
        surprised: ['Surprised', 'surprised', 'Surprise', 'Whoa', 'Amazed'],
        celebrate: ['Celebrate', 'celebrate', 'Cheer', 'Happy', 'Victory'],
      },
      morphMap: {
        smile: ['smile', 'mouthSmile', 'happy', 'joy'],
        laugh: ['laugh', 'mouthOpenSmile', 'joy_wide'],
        surprised: ['surprised', 'jawOpen', 'eyeWide', 'o_mouth'],
        blink: ['blink', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyesClosed'],
        browRaise: ['browInnerUp', 'browUp', 'eyebrowRaise'],
      },
    },
  },

  soundtrack: {
    url: null,
    expectedPath: 'public/assets/audio/twilight-theme.mp3',
    title: 'Twilight Music Box (Awaiting Audio)',
    volume: 0.45,
  },

  chapters: [
    {
      id: 'forest-entrance',
      index: 0,
      zoneId: 'forest-entrance',
      chapterNumber: 'Zone 01',
      title: 'Forest Entrance',
      subtitle: 'Carved timber arch & glowing lantern trailhead',
      message:
        'A quiet enchanted forest walk made just for you, Aswathy. Step beneath the lantern arch whenever you are ready.',
      authorNote: 'Chapter story copy attaches in the next pass.',
      splineProgress: 0.13,
      side: 'right',
      lateralOffset: 2.95,
      accentHex: '#f0b35e',
      lightingMood: 'twilight',
      characterPoses: {
        sreejith: 'wave',
        aswathy: 'wave',
      },
      cameraFocus: {
        position: [3.2, 2.8, 12.6],
        target: [-1.1, 1.6, 5.2],
      },
      photo: null,
      audioCueId: 'chime-soft',
    },
    {
      id: 'memory-pathway',
      index: 1,
      zoneId: 'memory-pathway',
      chapterNumber: 'Zone 02',
      title: 'Memory Pathway',
      subtitle: 'Glowing flower beds along the winding trail',
      message:
        'Lantern-lit stepping stones weave past mossy boulders and blooming twilight flowers, holding space for your favorite memories.',
      authorNote: 'Photograph reveal animations attach in the next pass.',
      splineProgress: 0.27,
      side: 'left',
      lateralOffset: 3.1,
      accentHex: '#f4c078',
      lightingMood: 'golden-glow',
      characterPoses: {
        sreejith: 'point',
        aswathy: 'surprised',
      },
      cameraFocus: {
        position: [5.4, 2.9, 6.2],
        target: [-0.4, 1.5, -1.6],
      },
      photo: {
        src: null,
        expectedPath: 'public/assets/photos/memory-01.webp',
        alt: 'Awaiting photo for Memory Pathway',
        caption: 'Memory 01 — photograph awaiting upload',
        dateLabel: '2026',
        aspectRatio: '3:4',
      },
      audioCueId: 'chime-warm',
    },
    {
      id: 'magical-playground',
      index: 2,
      zoneId: 'magical-playground',
      chapterNumber: 'Zone 03',
      title: 'Magical Playground',
      subtitle: 'Enchanted swing, mushroom rings & fairy lights',
      message:
        'A playful woodland clearing tucked beneath arched boughs and warm festoon lights, built for candid laughs along the way.',
      authorNote: 'Story copy attaches in the next pass.',
      splineProgress: 0.51,
      side: 'right',
      lateralOffset: 3.15,
      accentHex: '#e2a39b',
      lightingMood: 'golden-glow',
      characterPoses: {
        sreejith: 'laugh',
        aswathy: 'laugh',
      },
      cameraFocus: {
        position: [-4.6, 3.3, -7.8],
        target: [2.2, 1.7, -14.8],
      },
      photo: {
        src: null,
        expectedPath: 'public/assets/photos/memory-02.webp',
        alt: 'Awaiting photo for Magical Playground',
        caption: 'Memory 02 — photograph awaiting upload',
        dateLabel: '2026',
        aspectRatio: '4:3',
      },
      audioCueId: 'chime-warm',
    },
    {
      id: 'wishing-tree',
      index: 3,
      zoneId: 'wishing-tree',
      chapterNumber: 'Zone 04',
      title: 'Wishing Tree Clearing',
      subtitle: 'Ancient glowing tree draped with wish lanterns',
      message:
        'Beneath a towering canopy lit by moonlight shafts and hanging paper wishes, the path opens into a serene stone circle.',
      authorNote: 'Story copy attaches in the next pass.',
      splineProgress: 0.74,
      side: 'left',
      lateralOffset: 3.25,
      accentHex: '#c8b6f2',
      lightingMood: 'moonlit',
      characterPoses: {
        sreejith: 'turnTowardPartner',
        aswathy: 'turnTowardPartner',
      },
      cameraFocus: {
        position: [4.2, 3.6, -21.2],
        target: [-2.6, 2.4, -27.4],
      },
      photo: {
        src: null,
        expectedPath: 'public/assets/photos/memory-03.webp',
        alt: 'Awaiting photo for Wishing Tree Clearing',
        caption: 'Memory 03 — photograph awaiting upload',
        dateLabel: '2026',
        aspectRatio: '3:4',
      },
      audioCueId: 'chime-bell',
    },
    {
      id: 'fireworks-overlook',
      index: 4,
      zoneId: 'fireworks-overlook',
      chapterNumber: 'Zone 05',
      title: 'Starlight Overlook',
      subtitle: 'Wide midnight clearing ready for 2027 fireworks',
      message:
        'An open cliffside terrace with a quiet mirror pond and unobstructed night sky waiting for the New Year 2027 finale.',
      authorNote: 'Full fireworks show triggers in the finale chapter pass.',
      splineProgress: 0.94,
      side: 'right',
      lateralOffset: 3.3,
      accentHex: '#f6cf93',
      lightingMood: 'finale-midnight',
      characterPoses: {
        sreejith: 'celebrate',
        aswathy: 'celebrate',
      },
      cameraFocus: {
        position: [-4.8, 3.4, -31.8],
        target: [0.2, 2.4, -44.2],
      },
      photo: {
        src: null,
        expectedPath: 'public/assets/photos/finale-2027.webp',
        alt: 'Awaiting closing portrait photo for Starlight Overlook',
        caption: 'Closing Wish — photograph awaiting upload',
        dateLabel: 'New Year 2027',
        aspectRatio: '1:1',
      },
      audioCueId: 'chime-finale',
    },
  ],
};
