// Game Data: 8 Blueprint Regions, Ores (+ Gold), 14 Monsters & Bosses (incl. 그렌웰!), Buildings, Guns & Recipes
window.GameData = {
  REGIONS: {
    village: {
      id: 'village', name: '마을 (시작)', shortName: '마을', icon: '🏘️',
      cx: 0, cz: -295, radius: 58, color: '#6ec96b', mapColor: '#7be077',
      desc: '모험이 시작되는 평화로운 마을. 동료들이 자동으로 광석과 금을 생산해요!'
    },
    radiation: {
      id: 'radiation', name: '방사능 지역', shortName: '방사능', icon: '☢️',
      cx: 155, cz: -285, radius: 68, color: '#66d938', mapColor: '#78f542',
      desc: '초록빛 방사능이 뿜어져 나오는 위험 구역. 희귀한 방사능 수정이 가득해요!'
    },
    miner: {
      id: 'miner', name: '광부의 천국', shortName: '광부의 천국', icon: '⛏️',
      cx: 12, cz: -165, radius: 128, color: '#b59467', mapColor: '#d9b179',
      desc: '구리, 철, 다이아몬드, 그리고 반짝이는 금(Gold) 광맥이 넘쳐나는 천국!'
    },
    worldtree: {
      id: 'worldtree', name: '세계수의 영역', shortName: '세계수', icon: '🌳',
      cx: 0, cz: 24, radius: 105, color: '#34b87c', mapColor: '#3ee097',
      desc: '지도 중앙의 거대한 세계수! 빛나는 포털 안 초대형 비밀 성소에서만 히든 보스 그렌웰 조련사가 출몰해요!'
    },
    birds: {
      id: 'birds', name: '새들의 천국', shortName: '새들의 천국', icon: '🦅',
      cx: -145, cz: 195, radius: 128, color: '#91c95a', mapColor: '#b3e86b',
      desc: '거센 바람과 하늘새들이 사는 남서쪽 절벽. 보스 천공의 제왕이 하늘을 지배해요!'
    },
    monsters: {
      id: 'monsters', name: '괴물의 천국', shortName: '괴물의 천국', icon: '🐲',
      cx: 155, cz: 195, radius: 132, color: '#6b4d57', mapColor: '#a65c6b',
      desc: '무인도 대탐험의 강한 괴물들과 거대 보스 심연 레비아탄이 지배하는 야생 구역!'
    },
    sky: {
      id: 'sky', name: '하늘섬', shortName: '하늘섬', icon: '☁️',
      cx: -250, cz: -225, radius: 58, skyY: 42, color: '#7cd8ff', mapColor: '#8ce3ff',
      desc: '구름 위 떠 있는 신비한 섬! 순금 광맥과 전설의 천공 피닉스가 기다려요.'
    },
    whale: {
      id: 'whale', name: '고래의 집', shortName: '고래의 집', icon: '🐋',
      cx: -295, cz: 24, radius: 62, color: '#4ea2d9', mapColor: '#5ec2ff',
      desc: '거대한 전설 고래 그렌웰이 살고 있는 고래의 집! 남쪽 바다에는 바다 보스 괴장어도 출몰해요!'
    }
  },

  ORES: {
    stone: { id: 'stone', name: '돌·석탄', icon: '🪨', color: 0x7c848c, emissive: 0x111519, hp: 35, yieldMin: 2, yieldMax: 4, xp: 6 },
    copper: { id: 'copper', name: '구리 광석', icon: '🟠', color: 0xd97336, emissive: 0x3a1806, hp: 45, yieldMin: 2, yieldMax: 4, xp: 10 },
    iron: { id: 'iron', name: '철 광석', icon: '⚙️', color: 0xc2ccd6, emissive: 0x1c2530, hp: 60, yieldMin: 2, yieldMax: 4, xp: 14 },
    gold: { id: 'gold', name: '금 (Gold)', icon: '🪙', color: 0xffd22e, emissive: 0x6b4b00, hp: 75, yieldMin: 2, yieldMax: 5, xp: 22 },
    diamond: { id: 'diamond', name: '다이아몬드', icon: '💎', color: 0x4df0ff, emissive: 0x0d5c78, hp: 95, yieldMin: 1, yieldMax: 3, xp: 32 },
    radium: { id: 'radium', name: '방사능 수정', icon: '☢️', color: 0x7bff2e, emissive: 0x266e00, hp: 90, yieldMin: 1, yieldMax: 3, xp: 30 }
  },

  SPECIES: {
    rock_golem: {
      id: 'rock_golem', name: '바위 골렘', emoji: '🗿', region: 'miner', isBoss: false, model: 'golem',
      color: 0x8f8578, accent: 0xffcf40, scale: 1.15, maxHp: 110, atk: 16, minePower: 26, speed: 6.8,
      catchRate: 0.45, rideable: false, flyer: false, swimmer: false, defaultJob: 'mine',
      baseDrop: { gold: 1, iron: 2 }, desc: '광부의 천국 최고의 채굴 일꾼! 금과 철을 아주 빠르게 캐줘요.'
    },
    crystal_crab: {
      id: 'crystal_crab', name: '황금 수정게', emoji: '🦀', region: 'miner', isBoss: false, model: 'crab',
      color: 0xd96838, accent: 0xffd94a, scale: 1.0, maxHp: 85, atk: 14, minePower: 22, speed: 7.5,
      catchRate: 0.55, rideable: false, flyer: false, swimmer: true, defaultJob: 'mine',
      baseDrop: { gold: 2, copper: 2 }, desc: '등에 금과 수정이 자라는 무인도 대탐험의 단단한 게 괴물!'
    },
    tree_spirit: {
      id: 'tree_spirit', name: '세계수 정령', emoji: '🌿', region: 'worldtree', isBoss: false, model: 'spirit',
      color: 0x42f0a5, accent: 0xffe875, scale: 1.0, maxHp: 90, atk: 15, minePower: 16, speed: 9.0,
      catchRate: 0.52, rideable: false, flyer: true, swimmer: false, defaultJob: 'mine',
      baseDrop: { gold: 1, diamond: 1 }, desc: '세계수의 기운을 품은 정령. 친구가 되면 주변에서 반짝이며 도와줘요.'
    },
    rad_slime: {
      id: 'rad_slime', name: '방사능 슬라임', emoji: '🟢', region: 'radiation', isBoss: false, model: 'slime',
      color: 0x72ff2b, accent: 0xd9ff70, scale: 1.05, maxHp: 95, atk: 18, minePower: 20, speed: 7.4,
      catchRate: 0.48, rideable: false, flyer: false, swimmer: false, defaultJob: 'mine',
      baseDrop: { radium: 2, gold: 1 }, desc: '방사능 지역에서 태어난 초록 슬라임! 방사능 수정을 잘 캐요.'
    },
    wind_hawk: {
      id: 'wind_hawk', name: '바람 매', emoji: '🦅', region: 'birds', isBoss: false, model: 'bird',
      color: 0x4ca8ff, accent: 0xffffff, scale: 1.05, maxHp: 95, atk: 19, minePower: 14, speed: 11.5,
      catchRate: 0.48, rideable: true, flyer: true, swimmer: false, defaultJob: 'fight',
      baseDrop: { iron: 1, gold: 1 }, desc: '바람을 가르는 빠른 새! 포획해서 타고 하늘을 날 수 있어요.'
    },
    flame_parrot: {
      id: 'flame_parrot', name: '불꽃 앵무', emoji: '🦜', region: 'birds', isBoss: false, model: 'bird',
      color: 0xff5436, accent: 0xffd23b, scale: 0.95, maxHp: 90, atk: 21, minePower: 15, speed: 11.0,
      catchRate: 0.5, rideable: false, flyer: true, swimmer: false, defaultJob: 'fight',
      baseDrop: { copper: 2, gold: 1 }, desc: '불꽃 날개를 가진 화려한 새! 전투에서 아주 용감해요.'
    },
    island_raptor: {
      id: 'island_raptor', name: '무인도 랩터', emoji: '🦖', region: 'monsters', isBoss: false, model: 'raptor',
      color: 0x2ea35c, accent: 0xff9d2e, scale: 1.15, maxHp: 120, atk: 24, minePower: 16, speed: 10.8,
      catchRate: 0.42, rideable: true, flyer: false, swimmer: false, defaultJob: 'fight',
      baseDrop: { iron: 2, gold: 1 }, desc: '무인도 대탐험의 날렵한 공룡 괴물! 타고 달리면 엄청 빨라요.'
    },
    jungle_gorilla: {
      id: 'jungle_gorilla', name: '정글 킹콩', emoji: '🦍', region: 'monsters', isBoss: false, model: 'golem',
      color: 0x45353d, accent: 0xff5a36, scale: 1.25, maxHp: 145, atk: 26, minePower: 28, speed: 8.2,
      catchRate: 0.38, rideable: true, flyer: false, swimmer: false, defaultJob: 'mine',
      baseDrop: { gold: 2, iron: 2 }, desc: '무인도 대탐험의 힘센 거인 괴물! 채굴과 전투 둘 다 최강급!'
    },
    whale_pup: {
      id: 'whale_pup', name: '아기 고래 정령', emoji: '🐳', region: 'whale', isBoss: false, model: 'whale',
      color: 0x3b9eff, accent: 0xb8f0ff, scale: 1.2, maxHp: 125, atk: 19, minePower: 20, speed: 10.5,
      catchRate: 0.46, rideable: true, flyer: false, swimmer: true, defaultJob: 'mine',
      baseDrop: { gold: 2, diamond: 1 }, desc: '고래의 집의 귀여운 수호자! 물 위를 자유롭게 헤엄쳐요.'
    },
    sky_phoenix: {
      id: 'sky_phoenix', name: '천공 피닉스', emoji: '🔥', region: 'sky', isBoss: false, model: 'bird',
      color: 0xffb82e, accent: 0xfff08a, scale: 1.35, maxHp: 165, atk: 30, minePower: 24, speed: 13.5,
      catchRate: 0.34, rideable: true, flyer: true, swimmer: false, defaultJob: 'fight',
      baseDrop: { gold: 3, diamond: 1 }, desc: '하늘섬의 황금 불새! 타고 하늘 높이 날아오를 수 있어요.'
    },
    boss_leviathan: {
      id: 'boss_leviathan', name: '심연 레비아탄', emoji: '🐲', region: 'monsters', isBoss: true,
      bossTitle: '괴물의 천국 보스', model: 'leviathan', color: 0x1b7a9e, accent: 0x54f2ff, scale: 1.65,
      maxHp: 560, atk: 38, minePower: 42, speed: 12.2, catchRate: 0.24, rideable: true, flyer: false, swimmer: true,
      defaultJob: 'fight', baseDrop: { gold: 5, diamond: 2 },
      desc: '설계도 속 거대한 뿔과 날카로운 이빨을 가진 괴물의 천국 지배자 레비아탄! 포획하면 최강의 동료가 돼요!'
    },
    boss_gwaejangeo: {
      id: 'boss_gwaejangeo', name: '괴장어', emoji: '🐍', region: 'whale', isBoss: true,
      bossTitle: '심해 바다 보스', model: 'gwaejangeo', color: 0x4b53a6, accent: 0xffd24d, scale: 1.85,
      maxHp: 460, atk: 34, minePower: 36, speed: 13.5, catchRate: 0.28, rideable: true, flyer: false, swimmer: true,
      defaultJob: 'fight', baseDrop: { gold: 4, iron: 3 },
      desc: '고래의 집과 새들의 천국 사이 깊은 바다를 헤엄치는 거대 바다 보스 괴장어!'
    },
    boss_sky_king: {
      id: 'boss_sky_king', name: '천공의 제왕', emoji: '👑', region: 'birds', isBoss: true,
      bossTitle: '새들의 천국 보스', model: 'sky_boss', color: 0xd93654, accent: 0xffe066, scale: 1.6,
      maxHp: 520, atk: 36, minePower: 34, speed: 14.5, catchRate: 0.25, rideable: true, flyer: true, swimmer: false,
      defaultJob: 'fight', baseDrop: { gold: 5, diamond: 2 },
      desc: '뾰족한 날개와 세 개의 거대 발톱을 가진 새들의 천국 보스! 포획해서 하늘을 지배하세요!'
    },
    boss_grenwell: {
      id: 'boss_grenwell', name: '그렌웰', emoji: '🐋', region: 'whale', isBoss: true,
      bossTitle: '고래의 집 거대 고래', model: 'grenwell', color: 0x155fa8, accent: 0x7df9ff, scale: 2.35,
      maxHp: 680, atk: 42, minePower: 46, speed: 13.0, catchRate: 0.22, rideable: true, flyer: true, swimmer: true,
      defaultJob: 'mine', baseDrop: { gold: 6, diamond: 3 },
      desc: '고래의 집에 사는 전설의 거대 고래 그렌웰! 포획하면 거대한 등에 타고 바다와 하늘을 자유롭게 누빌 수 있어요!'
    },
    boss_grenwell_trainer: {
      id: 'boss_grenwell_trainer', name: '그렌웰 조련사', emoji: '🔱', region: 'worldtree', isBoss: true,
      bossTitle: '세계수 내부 전용 보스', model: 'grenwell_trainer', color: 0x2867cc, accent: 0xffd645, scale: 1.85,
      maxHp: 680, atk: 46, minePower: 44, speed: 13.5, catchRate: 0.22, rideable: true, flyer: true, swimmer: true,
      defaultJob: 'fight', baseDrop: { gold: 8, diamond: 4 },
      desc: '오직 세계수 내부 비밀 성소에서만 만날 수 있는 최강의 히든 보스! 거대한 그렌웰을 타고 황금 삼지창을 휘두르며 싸워요!'
    }
  },

  BUILDINGS: [
    { id: 'cabin', name: '아늑한 집', icon: '🏠', size: [7, 6.5, 6], cost: { stone: 2, copper: 1 }, desc: '한 번에 완성되는 따뜻한 나무 집! 문과 불빛 창문이 있어요.' },
    { id: 'gold_mansion', name: '황금 저택', icon: '🏰', size: [10, 9.5, 8], cost: { gold: 3, iron: 2 }, desc: '금빛 지붕과 2층 발코니가 있는 멋진 황금 대저택!' },
    { id: 'wood_block', name: '나무 벽/블록', icon: '🧱', size: [3, 3, 3], cost: { stone: 1 }, desc: '자유롭게 쌓아서 나만의 집과 성을 만들 수 있는 블록!' },
    { id: 'window_wall', name: '창문 벽', icon: '🪟', size: [3, 3, 3], cost: { stone: 1 }, desc: '따뜻한 노란 불빛이 새어 나오는 유리창 블록!' },
    { id: 'roof_block', name: '지붕', icon: '🔺', size: [3.4, 2.2, 3.4], cost: { stone: 1 }, desc: '벽 위에 올려 멋진 집 지붕을 완성해요!' },
    { id: 'campfire', name: '모닥불', icon: '🔥', size: [2, 2, 2], cost: { stone: 1 }, desc: '따뜻한 불빛을 밝히고 근처에 있으면 체력을 회복해 줘요!' },
    { id: 'gold_drill', name: '자동 금 채굴기', icon: '⚙️', size: [3, 4, 3], cost: { gold: 2, iron: 2 }, desc: '집 옆에 세워 두면 자동으로 금(Gold)을 캐서 모아 줘요!' }
  ],

  GUNS: {
    basic_gun: {
      id: 'basic_gun', tier: 1, name: '탐험 레이저 총', icon: '🔫', damage: 24, fireRate: 0.24, range: 56,
      bulletColor: 0x5ceeff, bodyColor: 0x3b4d66, accentColor: 0x5ceeff,
      desc: '기본 지급 원거리 총! 멀리서 괴물과 보스의 체력을 안전하게 깎아 포획할 수 있어요.'
    },
    gold_rifle: {
      id: 'gold_rifle', tier: 2, name: '황금 라이플', icon: '🔫', damage: 44, fireRate: 0.17, range: 70,
      bulletColor: 0xffdf42, bodyColor: 0xe6ac19, accentColor: 0xfff59e,
      desc: '금(Gold)으로 만든 초고속 연사 라이플! 데미지와 연사 속도가 크게 올라가요.'
    },
    plasma_cannon: {
      id: 'plasma_cannon', tier: 3, name: '방사능 플라즈마 캐논', icon: '⚡', damage: 78, fireRate: 0.34, range: 80,
      bulletColor: 0x8cff3b, bodyColor: 0x263829, accentColor: 0x8cff3b, splash: 5.5,
      desc: '방사능 수정과 다이아몬드로 만든 최강 폭발총! 거대 보스 사냥에 최강이에요.'
    }
  },

  RECIPES: [
    { id: 'sphere_basic', name: '일반 포획구 ×5', icon: '🔵', desc: '야생 괴물을 포획해 친구로 만드는 기본 포획구 5개', cost: { stone: 4, copper: 2 }, type: 'consumable', reward: { sphereBasic: 5 } },
    { id: 'sphere_gold', name: '황금 포획구 ×3', icon: '🟡', desc: '금으로 만든 강력한 포획구! 포획 성공률 2배', cost: { gold: 4, iron: 3 }, type: 'consumable', reward: { sphereGold: 3 } },
    { id: 'sphere_legend', name: '전설 보스 포획구 ×2', icon: '🟣', desc: '그렌웰·레비아탄·괴장어·천공의 제왕 포획에 특화된 초강력 포획구!', cost: { gold: 6, diamond: 2, radium: 2 }, type: 'consumable', reward: { sphereLegend: 2 } },
    { id: 'gun_gold_rifle', name: '황금 라이플', icon: '🔫', desc: '금과 철로 만드는 고속 연사 총! 공격력 44, 연사 속도 대폭 상승', cost: { gold: 5, iron: 4, copper: 3 }, type: 'gun', gunId: 'gold_rifle' },
    { id: 'gun_plasma_cannon', name: '방사능 플라즈마 캐논', icon: '⚡', desc: '강력한 초록 플라즈마 폭발탄을 발사하는 최강 총! 공격력 78', cost: { gold: 7, diamond: 2, radium: 3 }, type: 'gun', gunId: 'plasma_cannon' },
    { id: 'pickaxe_gold', name: '황금 곡괭이 & 검', icon: '⛏️', desc: '채굴력과 근접 공격력이 2배로 강력해져요!', cost: { gold: 6, iron: 5 }, type: 'upgrade', upgradeKey: 'goldTools' },
    { id: 'rad_suit', name: '방사능 방호복', icon: '🧪', desc: '방사능 지역에서도 전혀 피해를 입지 않아요!', cost: { iron: 6, copper: 5, gold: 3 }, type: 'upgrade', upgradeKey: 'radSuit' },
    { id: 'sky_wings', name: '하늘섬 황금 날개', icon: '🪽', desc: '점프력이 대폭 상승하고 공중에서 활강할 수 있어요!', cost: { gold: 8, diamond: 2 }, type: 'upgrade', upgradeKey: 'skyWings' },
    { id: 'heal_elixir', name: '세계수 회복 물약 ×2', icon: '💚', desc: '인벤토리에 보관해 두고 언제든 체력을 100% 회복할 수 있어요!', cost: { copper: 2, gold: 1 }, type: 'consumable', reward: { potions: 2 } }
  ]
};
