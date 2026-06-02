import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sword, 
  Shield, 
  Heart, 
  Coins, 
  ChevronRight, 
  Box, 
  Skull, 
  Zap,
  RefreshCw,
  ShoppingBag,
  Moon,
  Activity
} from 'lucide-react';

export enum RoomType {
  Combat = 'Combat',
  Treasure = 'Treasure',
  Rest = 'Rest',
  Shop = 'Shop',
  Event = 'Event',
  Entrance = 'Entrance',
  Boss = 'Boss',
  Shrine = 'Shrine'
}

export interface Item {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'consumable';
  value: number; // Attack for weapon, Defense for armor, Health for consumable
  price: number;
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  isBoss?: boolean;
  dialogue?: string[];
  mechanic?: 'lifesteal' | 'reflect' | 'double_attack' | 'armor_shred';
}

export interface Player {
  level: number;
  exp: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  gold: number;
  inventory: Item[];
  weapon: Item | null;
  armor: Item | null;
}

export enum UIState {
  Menu = 'Menu',
  Upgrade = 'Upgrade',
  Game = 'Game',
  GameOver = 'GameOver'
}

export interface MetaStats {
  soulFragments: number;
  bonusHp: number;
  bonusAtk: number;
  bonusDef: number;
}

export interface InteractionEvent {
  id: string;
  type: 'gamble' | 'riddle' | 'luck' | 'minigame' | 'puzzle';
  title: string;
  description: string;
  isResolved: boolean;
  data?: any;
  hint?: string; // Subtle hint for the user
}

export interface GameState {
  player: Player;
  floor: number;
  turnCount: number;
  currentRoom: {
    type: RoomType;
    description: string;
    enemy: Enemy | null;
    treasure: Item | null;
    isShop?: boolean;
    shopItems?: Item[];
    nextHint?: string;
    event?: InteractionEvent;
  };
  log: string[];
  isGameOver: boolean;
  uiState: UIState;
  meta: MetaStats;
}

const ITEMS: Item[] = [
  { id: 'rusty_sword', name: '녹슨 검', type: 'weapon', value: 3, price: 10 },
  { id: 'steel_blade', name: '강철 검', type: 'weapon', value: 8, price: 30 },
  { id: 'mythic_claymore', name: '신화의 대검', type: 'weapon', value: 18, price: 100 },
  { id: 'shadow_dagger', name: '그림자 단검', type: 'weapon', value: 12, price: 60 },
  { id: 'dragon_slayer', name: '용 살해자', type: 'weapon', value: 25, price: 200 },
  { id: 'leather_armor', name: '가죽 갑옷', type: 'armor', value: 2, price: 12 },
  { id: 'chainmail', name: '사슬 갑옷', type: 'armor', value: 5, price: 35 },
  { id: 'holy_plate', name: '신성한 판금 갑옷', type: 'armor', value: 12, price: 110 },
  { id: 'demon_plate', name: '악마의 갑옷', type: 'armor', value: 18, price: 180 },
  { id: 'ancient_cloak', name: '고대의 망토', type: 'armor', value: 8, price: 70 },
  { id: 'vampire_vest', name: '흡혈귀의 조끼', type: 'armor', value: 10, price: 90 },
  { id: 'health_potion', name: '체력 포션', type: 'consumable', value: 15, price: 12 },
  { id: 'big_potion', name: '대형 체력 포션', type: 'consumable', value: 45, price: 30 },
  { id: 'elixir', name: '생명의 정수', type: 'consumable', value: 100, price: 80 },
  { id: 'str_potion', name: '힘의 비약', type: 'consumable', value: 5, price: 50 },
  { id: 'def_potion', name: '방어의 영약', type: 'consumable', value: 3, price: 60 },
];

const BOSSES: Enemy[] = [
  { 
    name: '리치 마스터 "칼라둔"', 
    hp: 80, maxHp: 80, atk: 15, def: 6, 
    isBoss: true, 
    mechanic: 'lifesteal',
    dialogue: ["죽음은 끝이 아니라, 새로운 시작일 뿐이다...", "너의 영혼... 꽤나 달콤해 보이는군.", "심연은 결코 잊지 않는다."]
  },
  { 
    name: '고대 가디언 "아이기스"', 
    hp: 140, maxHp: 140, atk: 22, def: 14, 
    isBoss: true, 
    mechanic: 'reflect',
    dialogue: ["여기까지 온 불청객은 네가 처음이 아니다.", "나의 방패는 결코 뚫리지 않는다.", "고대의 규율을 어긴 죄... 죽음으로 갚아라."]
  },
  { 
    name: '그림자 군주 "바알"', 
    hp: 220, maxHp: 220, atk: 30, def: 12, 
    isBoss: true, 
    mechanic: 'double_attack',
    dialogue: ["어둠 속에서 비명을 지르게 해주마.", "너의 그림자가 너를 배신할 시간이다.", "희망은 이곳에서 가장 먼저 죽어가는 감정이지."]
  }
];

const ENEMIES = [
  { name: '자갈 슬라임', hp: 12, atk: 3, def: 0 },
  { name: '저주받은 해골', hp: 18, atk: 5, def: 1 },
  { name: '고블린 정찰병', hp: 16, atk: 4, def: 0 },
  { name: '동굴 박쥐', hp: 10, atk: 3, def: 0 },
  { name: '강철 골렘', hp: 45, atk: 9, def: 4 },
  { name: '그림자 추적자', hp: 30, atk: 12, def: 2 },
  { name: '심연의 용', hp: 90, atk: 20, def: 10 },
  { name: '부패한 전사', hp: 35, atk: 10, def: 3 },
  { name: '지옥의 사냥개', hp: 25, atk: 13, def: 1 },
];

const INITIAL_PLAYER: Player = {
  level: 1,
  exp: 0,
  hp: 80,
  maxHp: 80,
  atk: 10,
  def: 3,
  gold: 40,
  inventory: [],
  weapon: null,
  armor: null,
};

const ROOM_DESCRIPTIONS: Record<RoomType, string[]> = {
  [RoomType.Entrance]: [
    "공기가 축축하고 오래된 먼지 냄새가 납니다.",
    "무거운 돌문이 당신 뒤에서 쾅 소리를 내며 닫힙니다.",
    "희미한 횃불 빛이 끝없는 어둠 속으로 이어지는 길을 비춥니다.",
  ],
  [RoomType.Combat]: [
    "돌에 부딪히는 불길한 금속음이 들려옵니다.",
    "방 안에 고약한 악취가 진동합니다. 어둠 속에서 무언가 기다리고 있습니다.",
    "횃불이 흔들리며 차가운 바람이 방을 가로지릅니다.",
    "바닥에 흩어진 뼈들이 누군가의 불행한 최후를 말해줍니다.",
  ],
  [RoomType.Treasure]: [
    "희미한 금빛이 방 건너편에서 당신의 눈길을 사로잡습니다.",
    "먼지 쌓인 상자가 석상 위에 당당히 놓여 있습니다.",
    "방이 놀라울 정도로 깨끗하며, 작은 벨벳 쿠션 위에 물건이 놓여 있습니다.",
    "벽면 가득 보석들이 박혀 있어 눈이 부실 정도입니다.",
  ],
  [RoomType.Rest]: [
    "구석에서 신비한 샘물이 솟아나오며 따스한 기운을 내뿜습니다.",
    "방 안이 고요합니다. 숨을 고르기에 완벽한 장소입니다.",
    "부드러운 이끼가 카페트처럼 바닥을 덮고 있습니다.",
    "편안한 분위기에 몸의 긴장이 풀립니다.",
  ],
  [RoomType.Shop]: [
    "누더기를 걸친 정체불명의 상인이 당신을 보고 고개를 끄덕입니다.",
    "벽면 대대에 기묘한 장신구들이 진열되어 있습니다.",
    "동전 부딪히는 소리가 이 좁은 방 안에 울려 퍼집니다.",
    "상인의 눈이 어둠 속에서 기이하게 빛납니다.",
  ],
  [RoomType.Event]: [
    "벽에 기이한 문양들이 새겨져 있으며, 마력의 진동이 느껴집니다.",
    "수수께끼가 새겨진 받침대를 발견했습니다.",
    "유령 같은 형체가 나타나 비밀 통로를 가리킵니다.",
    "바닥에 오래된 고서가 펼쳐져 있습니다.",
  ],
  [RoomType.Boss]: [
    "방 중앙에 거대한 옥좌가 놓여 있고, 그 위에 위협적인 존재가 앉아 있습니다.",
    "이곳의 공기는 다른 곳과는 비교할 수 없을 정도로 무겁습니다.",
    "바닥 전체에 피와 마법의 흔적이 가득합니다.",
  ],
  [RoomType.Shrine]: [
    "아름다운 여신상이 놓인 성스러운 장소를 발견했습니다.",
    "신비로운 빛이 당신의 영혼을 어루만지는 것 같습니다.",
    "고대의 기도가 공중에 맴도는 듯한 착각이 듭니다.",
  ],
};

const getRoomTheme = (type: RoomType) => {
  switch (type) {
    case RoomType.Combat: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#2a1010_0%,#0a0a0b_100%)]', 
        border: 'border-red-900/50', 
        accent: 'text-red-500', 
        glow: 'shadow-[0_0_20px_rgba(255,0,0,0.15)]' 
      };
    case RoomType.Boss: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#22102a_0%,#0a0a0b_100%)]', 
        border: 'border-purple-800', 
        accent: 'text-purple-400', 
        glow: 'shadow-[0_0_30px_rgba(168,85,247,0.3)]' 
      };
    case RoomType.Treasure: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#2a2210_0%,#0a0a0b_100%)]', 
        border: 'border-amber-700/50', 
        accent: 'text-amber-400', 
        glow: 'shadow-[0_0_20px_rgba(251,191,36,0.2)]' 
      };
    case RoomType.Shop: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#1a1a20_0%,#0a0a0b_100%)]', 
        border: 'border-slate-700', 
        accent: 'text-slate-300', 
        glow: 'shadow-[0_0_15px_rgba(255,255,255,0.05)]' 
      };
    case RoomType.Rest: 
    case RoomType.Shrine:
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#10222a_0%,#0a0a0b_100%)]', 
        border: 'border-cyan-900/50', 
        accent: 'text-cyan-400', 
        glow: 'shadow-[0_0_20px_rgba(34,211,238,0.2)]' 
      };
    case RoomType.Event: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#102a1a_0%,#0a0a0b_100%)]', 
        border: 'border-emerald-900/50', 
        accent: 'text-emerald-400', 
        glow: 'shadow-[0_0_20px_rgba(52,211,153,0.15)]' 
      };
    default: 
      return { 
        bg: 'bg-[radial-gradient(circle_at_center,#1e1e24_0%,#151518_100%)]', 
        border: 'border-bento-border', 
        accent: 'text-bento-accent', 
        glow: '' 
      };
  }
};

const getRoomHint = (type: RoomType) => {
  const hints = {
    [RoomType.Combat]: [
      "피 냄새가 바람을 타고 건너옵니다.",
      "무거운 금속이 바닥을 끄는 소리가 들립니다.",
      "어둠 속에서 누군가의 거친 숨소리가 느껴집니다."
    ],
    [RoomType.Treasure]: [
      "공기 중에 기분 좋은 금속의 향기가 감돕니다.",
      "저 멀리서 정체 모를 광채가 반짝입니다.",
      "오래된 가죽과 동전의 냄새가 납니다."
    ],
    [RoomType.Rest]: [
      "지친 몸을 달래줄 따뜻한 온기가 느껴집니다.",
      "고요하고 은은한 물 흐르는 소리가 들려옵니다.",
      "마음이 평온해지는 신비로운 향취가 느껴집니다."
    ],
    [RoomType.Shop]: [
      "기묘한 상인들의 흥정 소리가 들려옵니다.",
      "동전 부딪히는 소리와 활기찬 분위기가 느껴집니다.",
      "오랜 여행자의 먼지 내음이 가득합니다."
    ],
    [RoomType.Event]: [
      "알 수 없는 마력의 파동이 공기를 진동시킵니다.",
      "누군가의 속삭임이 벽 너머에서 들려오는 듯합니다.",
      "기이한 현상이 눈앞에 펼쳐질 것만 같은 예감이 듭니다."
    ],
    [RoomType.Boss]: [
      "거대한 존재의 압도적인 위압감이 발끝부터 전해집니다.",
      "소름 끼치는 적막이 온 공간을 지배하고 있습니다.",
      "이곳의 끝에 재앙이 당신을 기다리고 있습니다."
    ],
    [RoomType.Shrine]: [
      "성스러운 빛의 기둥이 심연을 뚫고 내려오고 있습니다.",
      "고귀하고 맑은 기운이 영혼을 정화하는 듯합니다.",
      "신들의 시선이 이곳 머무르고 있는 것 같습니다."
    ],
    [RoomType.Entrance]: ["길의 시작이 보입니다."],
  };
  const list = hints[type] || ["앞을 알 수 없는 어둠이 계속됩니다."];
  return list[Math.floor(Math.random() * list.length)];
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const savedMeta = localStorage.getItem('dungeon_meta');
    const meta: MetaStats = savedMeta ? JSON.parse(savedMeta) : {
      soulFragments: 0,
      bonusHp: 0,
      bonusAtk: 0,
      bonusDef: 0
    };

    return {
      player: { 
        ...INITIAL_PLAYER,
        maxHp: INITIAL_PLAYER.maxHp + meta.bonusHp,
        hp: INITIAL_PLAYER.maxHp + meta.bonusHp,
        atk: INITIAL_PLAYER.atk + meta.bonusAtk,
        def: INITIAL_PLAYER.def + meta.bonusDef,
      },
      floor: 1,
      turnCount: 0,
      currentRoom: {
        type: RoomType.Entrance,
        description: ROOM_DESCRIPTIONS[RoomType.Entrance][0],
        enemy: null,
        treasure: null,
        nextHint: "앞길에 전투의 예감이 듭니다.", // Initial hint
      },
      log: ["무한의 던전에 오신 것을 환영합니다. 목숨을 걸고 아래로 내려가십시오."],
      isGameOver: false,
      uiState: UIState.Menu,
      meta
    };
  });

  // Save meta on changes
  useEffect(() => {
    localStorage.setItem('dungeon_meta', JSON.stringify(gameState.meta));
  }, [gameState.meta]);

  const logScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logScrollRef.current) {
      logScrollRef.current.scrollTop = logScrollRef.current.scrollHeight;
    }
  }, [gameState.log]);

  const addLog = (message: string) => {
    setGameState(prev => ({
      ...prev,
      log: [...prev.log.slice(-15), message]
    }));
  };

  const generateRoom = useCallback((floor: number): GameState['currentRoom'] => {
    let nextRoomType: RoomType;
    
    // DELAY BOSS: Every 10 floors instead of 5
    if (floor > 0 && floor % 10 === 0) {
      nextRoomType = RoomType.Boss;
    } else {
      const types = [
        RoomType.Combat, RoomType.Combat, RoomType.Combat,
        RoomType.Treasure, 
        RoomType.Rest, 
        RoomType.Shop, 
        RoomType.Event, 
        RoomType.Shrine
      ];
      nextRoomType = types[Math.floor(Math.random() * types.length)];
    }

    const descriptions = ROOM_DESCRIPTIONS[nextRoomType];
    const description = descriptions[Math.floor(Math.random() * descriptions.length)];

    let enemy: Enemy | null = null;
    let treasure: Item | null = null;
    let shopItems: Item[] = [];
    let event: InteractionEvent | undefined = undefined;

    if (nextRoomType === RoomType.Boss) {
      const bossIdx = Math.min(Math.floor((floor - 1) / 10), BOSSES.length - 1);
      const baseBoss = BOSSES[bossIdx];
      const scale = 1 + (floor - 1) * 0.15;
      
      const dialogue = baseBoss.dialogue ? baseBoss.dialogue[Math.floor(Math.random() * baseBoss.dialogue.length)] : "...";
      
      enemy = {
        ...baseBoss,
        hp: Math.floor(baseBoss.hp * scale),
        maxHp: Math.floor(baseBoss.hp * scale),
        atk: Math.floor(baseBoss.atk * scale),
        def: Math.floor(baseBoss.def * scale),
      };

      addLog(`[보스전] ${baseBoss.name}: "${dialogue}"`);

    } else if (nextRoomType === RoomType.Combat) {
      // Scale enemy pool based on floor (early/mid/late)
      let enemyPool = ENEMIES.slice(0, 4); // Early
      if (floor >= 12) enemyPool = ENEMIES.slice(4, 7); // Mid
      if (floor >= 25) enemyPool = ENEMIES.slice(6, 9); // Late
      
      const baseEnemy = enemyPool[Math.floor(Math.random() * enemyPool.length)];
      const scale = 1 + (floor - 1) * 0.08;
      
      enemy = {
        ...baseEnemy,
        hp: Math.floor(baseEnemy.hp * scale),
        maxHp: Math.floor(baseEnemy.hp * scale),
        atk: Math.floor(baseEnemy.atk * scale),
        def: Math.floor(baseEnemy.def * scale),
      };
    } else if (nextRoomType === RoomType.Treasure) {
      treasure = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    } else if (nextRoomType === RoomType.Shop) {
      shopItems = [...ITEMS].sort(() => 0.5 - Math.random()).slice(0, 5);
    } else if (nextRoomType === RoomType.Event) {
      const eventTypes: ('gamble' | 'riddle' | 'luck' | 'minigame' | 'puzzle')[] = ['gamble', 'riddle', 'luck', 'minigame', 'puzzle'];
      const chosenType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      
      if (chosenType === 'gamble') {
        event = {
          id: 'gamble_coin',
          type: 'gamble',
          title: '어둠의 도박사',
          description: '누더기를 걸친 자가 동전 던지기를 제안합니다. "당신의 자산 절반을 내기에 거시겠습니까?"',
          hint: '도박사의 눈이 탐욕스럽게 번뜩입니다. 하지만 운이 좋다면 대박이 날지도 모릅니다.',
          isResolved: false
        };
      } else if (chosenType === 'riddle') {
        const riddles = [
          { q: '2 더하기 2 곱하기 2는?', a: '6', options: ['8', '6', '4'] },
          { q: '심연에서 가장 어두운 것은?', a: '나의 그림자', options: ['밤', '그림자', '나의 그림자'] },
          { q: '금보다 무겁고 깃털보다 가벼운 것은?', a: '공기', options: ['물', '공기', '돌'] }
        ];
        const chosenRiddle = riddles[Math.floor(Math.random() * riddles.length)];
        event = {
          id: 'riddle_statue',
          type: 'riddle',
          title: '말하는 석상',
          description: chosenRiddle.q,
          hint: '석상의 눈이 파랗게 빛나는 걸 보니, 지혜로운 자에게는 상을 줄 것 같습니다.',
          isResolved: false,
          data: chosenRiddle
        };
      } else if (chosenType === 'luck') {
        const luckDescriptions = [
          { d: '우물 주변에서 상쾌한 향기가 납니다.', hint: '좋은 징조입니다.' },
          { d: '우물 주변에 붉은 이끼가 잔뜩 끼어 있습니다.', hint: '위험한 징조입니다.' },
          { d: '우물이 평범해 보이지만 왠지 차갑습니다.', hint: '운에 맡겨야 합니다.' }
        ];
        const luckInfo = luckDescriptions[Math.floor(Math.random() * luckDescriptions.length)];
        event = {
          id: 'luck_fountain',
          type: 'luck',
          title: '신비한 우물',
          description: luckInfo.d + ' 우물 안으로 손을 집어넣어 보시겠습니까?',
          hint: luckInfo.hint,
          isResolved: false
        };
      } else if (chosenType === 'minigame') {
        event = {
          id: 'mash_trap',
          type: 'minigame',
          title: '닫히는 돌문',
          description: '벽이 좁혀져 옵니다! 온 힘을 다해 벽을 밀어내야 합니다.',
          hint: '빠른 속도로 힘을 써야 합니다. (연타)',
          isResolved: false,
          data: { clicksNeeded: 10 + Math.floor(floor / 2), currentClicks: 0 }
        };
      } else if (chosenType === 'puzzle') {
        const puzzles = [
          { 
            q: '고대의 기둥에 세 가지 문양이 있습니다: 불, 물, 땅. "물은 불을 끄나 땅에 흡수되고, 불은 땅을 구우나 물에 꺼진다." 무엇을 먼저 활성화해야 할까요?', 
            a: '물', 
            options: ['불', '물', '땅'],
            hint: '순환의 원리입니다. 물의 역할에 집중하세요.'
          },
          { 
            q: '범인을 찾아야 합니다. A: "B가 범인이다.", B: "C가 범인이다.", C: "B가 거짓말을 하고 있다." 한 명만 진실을 말하고 있다면 범인은?', 
            a: 'A', 
            options: ['A', 'B', 'C'],
            hint: '진실의 개수를 따져보세요.'
          }
        ];
        const chosenPuzzle = puzzles[Math.floor(Math.random() * puzzles.length)];
        event = {
          id: 'puzzle_room',
          type: 'puzzle',
          title: '지혜의 시련',
          description: chosenPuzzle.q,
          hint: chosenPuzzle.hint,
          isResolved: false,
          data: chosenPuzzle
        };
      }
    }

    // Peak into the room AFTER the next one for a hint
    const futureFloor = floor + 1;
    let futureType: RoomType;
    if (futureFloor % 10 === 0) {
      futureType = RoomType.Boss;
    } else {
      const types = [RoomType.Combat, RoomType.Treasure, RoomType.Rest, RoomType.Shop, RoomType.Shrine, RoomType.Event];
      futureType = types[Math.floor(Math.random() * types.length)];
    }

    return { 
      type: nextRoomType, 
      description, 
      enemy, 
      treasure, 
      shopItems,
      event,
      nextHint: getRoomHint(futureType)
    };
  }, []);

  const handleNextRoom = () => {
    if (gameState.currentRoom.enemy && gameState.currentRoom.enemy.hp > 0) {
      addLog("적을 두고 도망칠 수 없습니다!");
      return;
    }

    const nextFloor = gameState.floor + 1;
    const nextRoom = generateRoom(nextFloor);
    
    setGameState(prev => ({
      ...prev,
      floor: nextFloor,
      turnCount: prev.turnCount + 1,
      currentRoom: nextRoom,
      log: [...prev.log, `${nextFloor}층으로 더 깊이 내려갑니다.`]
    }));
  };

  const calculateDamage = (atk: number, def: number) => {
    const variance = 0.9 + Math.random() * 0.3;
    let dmg = Math.floor(atk * variance) - def;
    const isCrit = Math.random() < 0.12;
    if (isCrit) dmg = Math.floor(dmg * 1.8);
    return { damage: Math.max(2, dmg), isCrit };
  };

  const handleAttack = () => {
    const { enemy } = gameState.currentRoom;
    if (!enemy) return;

    const playerAtk = gameState.player.atk + (gameState.player.weapon?.value || 0);
    const playerDef = gameState.player.def + (gameState.player.armor?.value || 0);

    const pDmg = calculateDamage(playerAtk, enemy.def);
    const newEnemyHp = Math.max(0, enemy.hp - pDmg.damage);
    
    let logs = [`당신은 ${enemy.name}에게 ${pDmg.damage}의 피해를 입혔습니다!${pDmg.isCrit ? " [치명타!]" : ""}`];

    if (newEnemyHp <= 0) {
      logs.push(`${enemy.name}을(를) 처치했습니다!`);
      const goldEarned = Math.floor(20 + Math.random() * 20 * (gameState.floor / 2));
      const expEarned = 20 + gameState.floor * 8;
      logs.push(`${goldEarned}G와 ${expEarned} EXP를 획득했습니다.`);
      
      const newExp = gameState.player.exp + expEarned;
      let newLevel = gameState.player.level;
      let newPlayerAtk = gameState.player.atk;
      let newPlayerMaxHp = gameState.player.maxHp;
      
      if (newExp >= newLevel * 45) {
        newLevel += 1;
        newPlayerAtk += 5;
        newPlayerMaxHp += 15;
        logs.push(`레벨 업! 이제 레벨 ${newLevel}입니다. 힘이 한층 더 솟아납니다!`);
      }

      setGameState(prev => ({
        ...prev,
        player: { 
          ...prev.player, 
          exp: newExp, 
          level: newLevel, 
          atk: newPlayerAtk, 
          maxHp: newPlayerMaxHp, 
          hp: Math.min(prev.player.hp + 20, newPlayerMaxHp),
          gold: prev.player.gold + goldEarned 
        },
        currentRoom: { ...prev.currentRoom, enemy: { ...enemy, hp: 0 } },
        log: [...prev.log, ...logs],
        turnCount: prev.turnCount + 1
      }));
    } else {
      let newPlayerHp = gameState.player.hp;
      let actualEnemyHp = newEnemyHp;
      
      // Boss Mechanics
      if (enemy.mechanic === 'reflect') {
        const reflectDmg = Math.floor(pDmg.damage * 0.2);
        newPlayerHp -= reflectDmg;
        logs.push(`반사 보호막에 부딪혀 ${reflectDmg}의 반사 피해를 입었습니다!`);
      } else if (enemy.mechanic === 'lifesteal') {
        const heal = Math.floor(pDmg.damage * 0.4);
        actualEnemyHp = Math.min(enemy.maxHp, actualEnemyHp + heal);
        logs.push(`${enemy.name}이 생기를 흡수하여 ${heal}만큼 회복합니다!`);
      }

      // Enemy Turn
      let enemyTotalDmg = 0;
      const attackCount = enemy.mechanic === 'double_attack' ? 2 : 1;

      for (let i = 0; i < attackCount; i++) {
        const eDmg = calculateDamage(enemy.atk, playerDef);
        newPlayerHp -= eDmg.damage;
        enemyTotalDmg += eDmg.damage;
      }
      
      logs.push(`${enemy.name}의 ${attackCount > 1 ? '연속 ' : ''}공격으로 ${enemyTotalDmg}의 피해를 입었습니다!`);

      if (newPlayerHp <= 0) {
        const fragmentsEarned = Math.floor(gameState.floor * 4 + gameState.player.gold / 4);
        setGameState(prev => ({
          ...prev,
          player: { ...prev.player, hp: 0 },
          isGameOver: true,
          uiState: UIState.GameOver,
          meta: { ...prev.meta, soulFragments: prev.meta.soulFragments + fragmentsEarned },
          log: [...prev.log, ...logs, `당신의 여정은 여기서 끝납니다. 죽음이 당신을 삼켰습니다.`, `이번 여정에서 ${fragmentsEarned}개의 영혼 조각을 회수했습니다.`]
        }));
      } else {
        setGameState(prev => ({
          ...prev,
          player: { ...prev.player, hp: newPlayerHp },
          currentRoom: { ...prev.currentRoom, enemy: { ...enemy, hp: newEnemyHp } },
          log: [...prev.log, ...logs],
          turnCount: prev.turnCount + 1
        }));
      }
    }
  };

  const handleDefense = () => {
    const { enemy } = gameState.currentRoom;
    if (!enemy) return;

    const playerDef = (gameState.player.def + (gameState.player.armor?.value || 0)) * 2;
    const eDmg = calculateDamage(enemy.atk, playerDef);
    const newPlayerHp = Math.max(0, gameState.player.hp - eDmg.damage);
    
    let logs = ["당신은 방어 자세를 취합니다. 피해량이 감소합니다."];
    logs.push(`${enemy.name}의 공격을 방어하여 ${eDmg.damage}의 피해만 입었습니다!`);

    if (newPlayerHp <= 0) {
      const fragmentsEarned = Math.floor(gameState.floor * 2 + gameState.player.gold / 5);
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, hp: 0 },
        isGameOver: true,
        uiState: UIState.GameOver,
        meta: { ...prev.meta, soulFragments: prev.meta.soulFragments + fragmentsEarned },
        log: [...prev.log, ...logs, "방어했음에도 불구하고 치명적인 일격을 입었습니다.", `이번 여정에서 ${fragmentsEarned}개의 영혼 조각을 회수했습니다.`]
      }));
    } else {
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, hp: newPlayerHp },
        log: [...prev.log, ...logs],
        turnCount: prev.turnCount + 1
      }));
    }
  };

  const handleGamble = (bet: number) => {
    const { gold } = gameState.player;
    if (gold < bet) {
      addLog("골드가 부족합니다!");
      return;
    }
    const win = Math.random() < 0.5;
    if (win) {
      addLog(`내기에서 이겼습니다! ${bet}G를 획득했습니다.`);
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, gold: prev.player.gold + bet },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    } else {
      addLog(`내기에서 졌습니다... ${bet}G를 잃었습니다.`);
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, gold: prev.player.gold - bet },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    }
  };

  const handleRiddle = (choice: string) => {
    const event = gameState.currentRoom.event;
    if (!event || event.isResolved) return;
    const { data } = event;
    if (choice === data.a) {
      addLog("정답입니다! 석상이 기뻐하며 당신의 능력을 강화해줍니다.");
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, atk: prev.player.atk + 2, maxHp: prev.player.maxHp + 5, hp: prev.player.hp + 5 },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    } else {
      addLog("틀렸습니다! 석상이 분노하여 번개를 내립니다.");
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, hp: Math.max(1, prev.player.hp - 15) },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    }
  };

  const handleMinigame = () => {
    const event = gameState.currentRoom.event;
    if (!event || event.isResolved || event.type !== 'minigame') return;

    const currentClicks = (event.data.currentClicks || 0) + 1;
    const clicksNeeded = event.data.clicksNeeded;

    if (currentClicks >= clicksNeeded) {
      addLog("힘겹게 벽을 밀어내어 탈출했습니다! 근력이 강화된 것 같습니다.");
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, atk: prev.player.atk + 1, def: prev.player.def + 1 },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    } else {
      setGameState(prev => ({
        ...prev,
        currentRoom: { 
          ...prev.currentRoom, 
          event: prev.currentRoom.event ? { 
            ...prev.currentRoom.event, 
            data: { ...prev.currentRoom.event.data, currentClicks } 
          } : undefined 
        }
      }));
    }
  };

  const handlePuzzle = (choice: string) => {
    const event = gameState.currentRoom.event;
    if (!event || event.isResolved || event.type !== 'puzzle') return;
    const { data } = event;
    if (choice === data.a) {
      addLog("정교한 장치가 풀렸습니다! 숨겨져 있던 보물을 찾았습니다.");
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, gold: prev.player.gold + 60, exp: prev.player.exp + 40 },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    } else {
      addLog("잘못된 선택입니다! 고고학의 교훈을 뼈저리게 느낍니다.");
      setGameState(prev => ({
        ...prev,
        player: { ...prev.player, hp: Math.max(1, prev.player.hp - 20) },
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
    }
  };

  const handleLuck = (roll: boolean) => {
    if (!roll) {
      addLog("조심스럽게 우물을 지나칩니다.");
      setGameState(prev => ({
        ...prev,
        currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
      }));
      return;
    }

    // Use a hint to bias outcomes slightly if desired, or just for flavor
    const luckyRoll = Math.random();
    let outcome;
    if (gameState.currentRoom.event?.hint === '좋은 징조입니다.') {
      // 80% good outcomes
      const goodOutcomes = [
        { msg: "맑은 물을 마셔 체력이 회복됩니다!", action: (p: Player) => ({ ...p, hp: Math.min(p.maxHp, p.hp + 30) }) },
        { msg: "우물 바닥에서 보물을 발견했습니다!", action: (p: Player) => ({ ...p, gold: p.gold + 50 }) },
        { msg: "우물의 기운이 당신을 더 강하게 만듭니다.", action: (p: Player) => ({ ...p, atk: p.atk + 3 }) }
      ];
      outcome = luckyRoll < 0.2 ? { msg: "이런! 우물 안의 괴물에게 물렸습니다.", action: (p: Player) => ({ ...p, hp: Math.max(1, p.hp - 20) }) } : goodOutcomes[Math.floor(luckyRoll * goodOutcomes.length)];
    } else if (gameState.currentRoom.event?.hint === '위험한 징조입니다.') {
      // 80% bad outcomes
      outcome = luckyRoll < 0.8 ? { msg: "이런! 우물 안의 괴물에게 물렸습니다.", action: (p: Player) => ({ ...p, hp: Math.max(1, p.hp - 20) }) } : { msg: "말도 안 돼! 위기 속에서 소중한 반지를 발견했습니다.", action: (p: Player) => ({ ...p, gold: p.gold + 80 }) };
    } else {
      const allOutcomes = [
        { msg: "맑은 물을 마셔 체력이 회복됩니다!", action: (p: Player) => ({ ...p, hp: Math.min(p.maxHp, p.hp + 30) }) },
        { msg: "우물 바닥에서 보물을 발견했습니다!", action: (p: Player) => ({ ...p, gold: p.gold + 50 }) },
        { msg: "이런! 우물 안의 괴물에게 물렸습니다.", action: (p: Player) => ({ ...p, hp: Math.max(1, p.hp - 20) }) },
        { msg: "우물의 기운이 당신을 더 강하게 만듭니다.", action: (p: Player) => ({ ...p, atk: p.atk + 3 }) }
      ];
      outcome = allOutcomes[Math.floor(Math.random() * allOutcomes.length)];
    }

    addLog(outcome.msg);
    setGameState(prev => ({
      ...prev,
      player: outcome.action(prev.player),
      currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined }
    }));
  };

  const handleLoot = () => {
    const { treasure } = gameState.currentRoom;
    if (!treasure) return;

    if (gameState.player.inventory.length >= 9) {
      addLog("가방이 가득 찼습니다!");
      return;
    }

    setGameState(prev => ({
      ...prev,
      player: {
        ...prev.player,
        inventory: [...prev.player.inventory, treasure]
      },
      currentRoom: { ...prev.currentRoom, treasure: null },
      log: [...prev.log, `${treasure.name}을(를) 획득했습니다!`],
      turnCount: prev.turnCount + 1
    }));
  };

  const handleBuy = (item: Item) => {
    if (gameState.player.gold < item.price) {
      addLog("골드가 부족합니다!");
      return;
    }
    if (gameState.player.inventory.length >= 9) {
      addLog("가방이 가득 찼습니다!");
      return;
    }

    setGameState(prev => ({
      ...prev,
      player: {
        ...prev.player,
        gold: prev.player.gold - item.price,
        inventory: [...prev.player.inventory, item]
      },
      currentRoom: {
        ...prev.currentRoom,
        shopItems: prev.currentRoom.shopItems?.filter(i => i !== item)
      },
      log: [...prev.log, `${item.name}을(를) ${item.price}G에 구매했습니다.`],
      turnCount: prev.turnCount + 1
    }));
  };

  const handleUseItem = (itemIndex: number) => {
    const item = gameState.player.inventory[itemIndex];
    if (!item) return;

    let newPlayer = { ...gameState.player };
    newPlayer.inventory = [...newPlayer.inventory];
    newPlayer.inventory.splice(itemIndex, 1);

    if (item.type === 'consumable') {
      if (item.id === 'str_potion') {
        newPlayer.atk += item.value;
        addLog(`${item.name}을 사용하여 영구적으로 공격력이 ${item.value} 증가했습니다.`);
      } else {
        newPlayer.hp = Math.min(newPlayer.maxHp, newPlayer.hp + item.value);
        addLog(`${item.name} 사용하여 ${item.value}의 체력을 회복했습니다.`);
      }
    } else if (item.type === 'weapon') {
      if (newPlayer.weapon) newPlayer.inventory.push(newPlayer.weapon);
      newPlayer.weapon = item;
      addLog(`${item.name} 장착했습니다. (공격력 +${item.value})`);
    } else if (item.type === 'armor') {
      if (newPlayer.armor) newPlayer.inventory.push(newPlayer.armor);
      newPlayer.armor = item;
      addLog(`${item.name} 장착했습니다. (방어력 +${item.value})`);
    }

    setGameState(prev => ({
      ...prev,
      player: newPlayer,
      turnCount: prev.turnCount + 1
    }));
  };

  const handleRest = () => {
    const healAmount = Math.floor(gameState.player.maxHp * 0.5);
    setGameState(prev => ({
      ...prev,
      player: { ...prev.player, hp: Math.min(prev.player.maxHp, prev.player.hp + healAmount) },
      currentRoom: { ...prev.currentRoom, type: RoomType.Rest, description: "몸이 한결 가벼워졌습니다." },
      log: [...prev.log, `안식을 취하여 ${healAmount}의 체력을 회복했습니다.`],
      turnCount: prev.turnCount + 1
    }));
  };

  const handlePray = () => {
    const outcomes = [
      { msg: "신성한 기운이 몸을 감쌉니다. 최대 체력이 5 증가합니다.", action: () => setGameState(prev => ({ ...prev, player: { ...prev.player, maxHp: prev.player.maxHp + 5, hp: prev.player.hp + 5 } })) },
      { msg: "무기에 신비로운 힘이 깃듭니다. 공격력이 2 증가합니다.", action: () => setGameState(prev => ({ ...prev, player: { ...prev.player, atk: prev.player.atk + 2 } })) },
      { msg: "방어의 가호를 받습니다. 기본 방어력이 1 증가합니다.", action: () => setGameState(prev => ({ ...prev, player: { ...prev.player, def: prev.player.def + 1 } })) },
    ];
    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    addLog(outcome.msg);
    outcome.action();
    setGameState(prev => ({ ...prev, currentRoom: { ...prev.currentRoom, type: RoomType.Event, description: "기도를 마치자 빛이 희미해졌습니다." } }));
  };

  const resetGame = () => {
    setGameState(prev => ({
      ...prev,
      player: { 
        ...INITIAL_PLAYER,
        maxHp: INITIAL_PLAYER.maxHp + prev.meta.bonusHp,
        hp: INITIAL_PLAYER.maxHp + prev.meta.bonusHp,
        atk: INITIAL_PLAYER.atk + prev.meta.bonusAtk,
        def: INITIAL_PLAYER.def + prev.meta.bonusDef,
      },
      floor: 1,
      turnCount: 0,
      currentRoom: {
        type: RoomType.Entrance,
        description: ROOM_DESCRIPTIONS[RoomType.Entrance][0],
        enemy: null,
        treasure: null,
        nextHint: "앞길에 전투의 예감이 듭니다.",
      },
      log: ["새로운 여정이 시작됩니다. 이번에는 끝까지 살아남기를."],
      isGameOver: false,
      uiState: UIState.Game
    }));
  };

  const handleUpgrade = (stat: 'hp' | 'atk' | 'def') => {
    const cost = 15 + (stat === 'hp' ? gameState.meta.bonusHp * 3 : stat === 'atk' ? gameState.meta.bonusAtk * 8 : gameState.meta.bonusDef * 12);
    
    if (gameState.meta.soulFragments < cost) {
      addLog("영혼 조각이 부족합니다!");
      return;
    }

    setGameState(prev => ({
      ...prev,
      meta: {
        ...prev.meta,
        soulFragments: prev.meta.soulFragments - cost,
        bonusHp: stat === 'hp' ? prev.meta.bonusHp + 10 : prev.meta.bonusHp,
        bonusAtk: stat === 'atk' ? prev.meta.bonusAtk + 2 : prev.meta.bonusAtk,
        bonusDef: stat === 'def' ? prev.meta.bonusDef + 1 : prev.meta.bonusDef,
      }
    }));
    addLog(`${stat === 'hp' ? '생명력' : stat === 'atk' ? '공격력' : '방어력'}이 강화되었습니다!`);
  };

  const getRoomTypeName = (type: RoomType) => {
    const names = {
      [RoomType.Combat]: '전투의 방',
      [RoomType.Treasure]: '비밀의 방',
      [RoomType.Rest]: '평화로운 처소',
      [RoomType.Shop]: '떠돌이 상점',
      [RoomType.Event]: '기묘한 조우',
      [RoomType.Entrance]: '던전 입구',
      [RoomType.Boss]: '지배자의 방',
      [RoomType.Shrine]: '성스러운 신전',
    };
    return names[type];
  };

  const theme = getRoomTheme(gameState.currentRoom.type);

  if (gameState.uiState === UIState.Menu) {
    return (
      <div className="min-h-screen bg-bento-bg flex justify-center items-center p-4">
        <div className="max-w-[1024px] w-full h-[768px] bg-bento-card border border-bento-border rounded-xl flex flex-col items-center justify-center space-y-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 pointer-events-none select-none flex items-center justify-center">
            <div className="text-[300px] font-black uppercase tracking-tighter">DUNGEON</div>
          </div>
          
          <div className="text-center z-10">
            <h1 className="font-serif italic text-6xl text-bento-gold mb-2 drop-shadow-lg">무한의 던전</h1>
            <p className="text-sm tracking-[4px] uppercase opacity-40 font-mono">The Infinite Dungeon</p>
          </div>

          <div className="flex flex-col gap-4 w-64 z-10">
            <button 
              onClick={() => setGameState(prev => ({ ...prev, uiState: UIState.Game }))}
              className="bg-bento-accent/10 border border-bento-accent/30 hover:bg-bento-accent/20 text-bento-accent py-4 rounded-xl font-bold uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
            >
              탐험 시작
            </button>
            <button 
              onClick={() => setGameState(prev => ({ ...prev, uiState: UIState.Upgrade }))}
              className="bg-bento-gold/10 border border-bento-gold/30 hover:bg-bento-gold/20 text-bento-gold py-4 rounded-xl font-bold uppercase tracking-widest transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" /> 능력 강화
            </button>
          </div>

          <div className="text-[11px] opacity-30 font-mono uppercase tracking-widest z-10">
            당신의 영혼은 {gameState.meta.soulFragments}개의 조각으로 흩어져 있습니다.
          </div>
        </div>
      </div>
    );
  }

  if (gameState.uiState === UIState.Upgrade) {
    return (
      <div className="min-h-screen bg-bento-bg flex justify-center items-center p-4">
        <div className="max-w-[1024px] w-full h-[768px] bg-bento-card border border-bento-border rounded-xl flex flex-col p-8 relative overflow-hidden">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h1 className="text-3xl font-serif italic text-bento-gold">영혼 강화소</h1>
              <p className="text-xs opacity-50 uppercase tracking-widest">Upgrade your essence with soul fragments</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-zinc-500 uppercase block leading-none font-bold tracking-tighter">보유 조각량</span>
              <span className="text-2xl font-mono text-bento-gold">{gameState.meta.soulFragments} <span className="text-sm opacity-50 font-sans tracking-normal">영혼</span></span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 flex-1">
            {[
              { id: 'hp' as const, name: '생명력 강화', icon: Heart, val: `+${gameState.meta.bonusHp}`, cost: 15 + gameState.meta.bonusHp * 3, desc: '기본 최대 체력을 10 증가시킵니다.' },
              { id: 'atk' as const, name: '공격력 강화', icon: Sword, val: `+${gameState.meta.bonusAtk}`, cost: 15 + gameState.meta.bonusAtk * 8, desc: '기본 공격력을 2 증가시킵니다.' },
              { id: 'def' as const, name: '방어력 강화', icon: Shield, val: `+${gameState.meta.bonusDef}`, cost: 15 + gameState.meta.bonusDef * 12, desc: '기본 방어력을 1 증가시킵니다.' },
            ].map(up => (
              <div key={up.id} className="bg-black/40 border border-white/5 rounded-2xl p-6 flex flex-col items-center justify-between text-center group hover:border-bento-gold/30 transition-all">
                <div className="space-y-4">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-bento-gold/10 transition-colors">
                    <up.icon className="w-8 h-8 text-bento-gold" />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">{up.name}</h2>
                    <p className="text-xs opacity-40 mt-1">{up.desc}</p>
                  </div>
                  <div className="text-2xl font-mono text-bento-gold">{up.val}</div>
                </div>
                
                <button 
                  onClick={() => handleUpgrade(up.id)}
                  className="w-full bg-bento-gold/10 border border-bento-gold/20 hover:bg-bento-gold/20 py-3 rounded-xl font-bold text-xs uppercase transition-all disabled:opacity-20"
                  disabled={gameState.meta.soulFragments < up.cost}
                >
                  강화 비용: {up.cost}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <button 
              onClick={() => setGameState(prev => ({ ...prev, uiState: UIState.Menu }))}
              className="bg-white/5 border border-white/10 px-12 py-4 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all"
            >
              돌아가기
            </button>
          </div>
        </div>
      </div>
    );
  }

    return (
      <div className="min-h-screen bg-bento-bg flex justify-center py-8 lg:items-center p-4 overflow-y-auto">
        <div className="max-w-7xl w-full min-h-[850px] lg:h-[90vh] grid grid-cols-1 grid-rows-none lg:grid-cols-12 lg:grid-rows-12 gap-4 relative">
          
          {/* Header Card TEST */}
          <div className="lg:col-span-12 lg:row-span-1 bg-bento-card border border-bento-border border-b-2 border-b-bento-accent rounded-xl px-4 py-3 flex items-center justify-between overflow-hidden shadow-lg order-1">
            <h1 className="font-mono font-bold text-bento-accent tracking-[2px] uppercase text-lg">
              [ 🏰 던전 층수: {gameState.floor} ]
            </h1>
            <div className="font-mono text-sm opacity-60">
              턴: {gameState.turnCount} | 코드: 0x{Math.abs(gameState.turnCount * 1234).toString(16).toUpperCase()}
            </div>
          </div>

          {/* Room Card - THEMED */}
          <div className={`lg:col-span-8 lg:row-span-7 bg-bento-card border ${theme.border} ${theme.glow} rounded-xl relative overflow-hidden transition-all duration-700 ${theme.bg} order-2 min-h-[400px]`}>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
              <div className="text-[120px] md:text-[150px] opacity-5 md:opacity-10 grayscale">
                {gameState.currentRoom.type === RoomType.Boss ? '👹' : gameState.currentRoom.enemy ? '☠️' : gameState.currentRoom.treasure ? '🎁' : gameState.currentRoom.type === RoomType.Shop ? '💰' : gameState.currentRoom.type === RoomType.Shrine ? '⛩️' : '✨'}
              </div>
            </div>
            
            <div className="h-full p-5 lg:p-8 flex flex-col relative z-10 overflow-y-auto custom-scrollbar">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={gameState.floor}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="min-h-full flex flex-col"
                >
                  <div className="absolute top-0 right-0 text-[10px] opacity-30 font-mono flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full animate-pulse ${theme.accent.replace('text-', 'bg-')}`}></div>
                    SEC-00{gameState.floor}
                  </div>
                  
                  {/* Room Content */}
                  <div className="flex-1 flex flex-col justify-end space-y-6 pb-2 pt-6">
                    <div className="space-y-4">
                      <h2 className={`font-serif italic text-2xl md:text-5xl leading-tight ${theme.accent}`}>
                        {gameState.currentRoom.enemy && gameState.currentRoom.enemy.hp > 0 
                          ? `${gameState.currentRoom.enemy.name} 조우!` 
                          : getRoomTypeName(gameState.currentRoom.type)}
                      </h2>
                      <p className="text-sm md:text-lg text-zinc-300 max-w-xl leading-relaxed font-light">
                        {gameState.currentRoom.description}
                      </p>
                    </div>

                    {/* Combat HUD Overlay */}
                    {gameState.currentRoom.enemy && gameState.currentRoom.enemy.hp > 0 && (
                      <div className="bg-black/50 border border-white/5 p-4 rounded-xl backdrop-blur-md max-w-sm shadow-xl">
                        <div className="flex justify-between items-center mb-3">
                          <span className={`font-bold text-xs uppercase tracking-wider flex items-center gap-2 ${theme.accent}`}>
                            <Skull className="w-4 h-4" /> {gameState.currentRoom.enemy.name}
                          </span>
                          <span className="text-[10px] opacity-50 font-mono">예상 HP: {gameState.currentRoom.enemy.hp}</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <motion.div 
                            className={`h-full ${gameState.currentRoom.type === RoomType.Boss ? 'bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]' : 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]'}`}
                            initial={{ width: '100%' }}
                            animate={{ width: `${(gameState.currentRoom.enemy.hp / gameState.currentRoom.enemy.maxHp) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Treasure / Shop / Rest Overlay */}
                    {(gameState.currentRoom.treasure || gameState.currentRoom.shopItems?.length || gameState.currentRoom.type === RoomType.Rest || gameState.currentRoom.type === RoomType.Shrine) && (
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5 mt-4">
                        {gameState.currentRoom.treasure && (
                          <div className="relative group">
                            <button onClick={handleLoot} className="bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-amber-400 px-6 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center gap-2 shadow-lg">
                              <Box className="w-4 h-4" /> 획득하기
                            </button>
                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black p-2 border border-white/10 rounded text-[10px] whitespace-nowrap z-50 shadow-2xl">
                              {gameState.currentRoom.treasure.name} (<span className="text-amber-400">+{gameState.currentRoom.treasure.value}</span>)
                            </div>
                          </div>
                        )}
                        {gameState.currentRoom.shopItems?.map(item => (
                          <div key={item.id} className="relative group">
                            <button onClick={() => handleBuy(item)} className="bg-white/5 border border-white/10 hover:border-bento-gold/50 px-4 py-3 rounded-xl text-[11px] text-center transition-all group min-w-[100px]">
                              <span className="block font-bold group-hover:text-bento-gold truncate">{item.name}</span>
                              <span className="text-bento-gold/70 font-mono tracking-tighter">{item.price}G</span>
                            </button>
                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black p-2 border border-white/10 rounded text-[10px] whitespace-nowrap z-50 shadow-2xl">
                              기능: +{item.value} {item.type === 'weapon' ? '공격력' : item.type === 'armor' ? '방어력' : '회복'}
                            </div>
                          </div>
                        ))}
                        {gameState.currentRoom.type === RoomType.Rest && gameState.currentRoom.description !== "몸이 한결 가벼워졌습니다." && (
                          <button onClick={handleRest} className="bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 px-6 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center gap-2 shadow-lg">
                            <Zap className="w-4 h-4" /> 휴식하기
                          </button>
                        )}
                        {gameState.currentRoom.type === RoomType.Shrine && gameState.currentRoom.description !== "기도를 마치자 빛이 희미해졌습니다." && (
                          <button onClick={handlePray} className="bg-purple-500/10 border border-purple-500/30 hover:bg-purple-500/20 text-purple-400 px-6 py-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center gap-2 shadow-lg">
                            <Moon className="w-4 h-4" /> 기도하기
                          </button>
                        )}
                      </div>
                    )}

                    {/* Interactive Event Overlay */}
                    {gameState.currentRoom.event && !gameState.currentRoom.event.isResolved && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 p-4 md:p-6 bg-emerald-900/20 border border-emerald-500/30 rounded-2xl backdrop-blur-xl relative overflow-hidden group shadow-2xl"
                      >
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                          <Activity className="w-16 h-16 text-emerald-400 rotate-12" />
                        </div>
                        <div className="flex items-center gap-3 mb-3">
                          <Activity className="w-5 h-5 text-emerald-400" />
                          <h3 className="text-lg md:text-xl font-serif italic text-emerald-300 trekking-tight">{gameState.currentRoom.event.title}</h3>
                        </div>
                        <p className="text-xs md:text-sm text-zinc-300 leading-relaxed italic mb-2">
                          "{gameState.currentRoom.event.description}"
                        </p>
                        
                        {/* Event Hint */}
                        {gameState.currentRoom.event.hint && (
                          <div className="text-[9px] md:text-[10px] text-emerald-400/70 mb-4 font-mono italic flex items-center gap-1">
                            <span className="text-emerald-300 font-bold">💡 HINT:</span> {gameState.currentRoom.event.hint}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-3">
                          {gameState.currentRoom.event.type === 'gamble' && (
                            <>
                              <button onClick={() => handleGamble(Math.floor(gameState.player.gold / 2))} className="bg-emerald-500/30 border border-emerald-500/50 hover:bg-emerald-500/50 text-white px-6 py-3 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2">
                                <Coins className="w-4 h-4" /> 절반 베팅
                              </button>
                              <button onClick={() => setGameState(prev => ({ ...prev, currentRoom: { ...prev.currentRoom, event: prev.currentRoom.event ? { ...prev.currentRoom.event, isResolved: true } : undefined } }))} className="bg-white/5 border border-white/10 hover:bg-white/10 text-white/50 px-6 py-3 rounded-xl text-xs font-bold transition-all">
                                물러나기
                              </button>
                            </>
                          )}
                          {(gameState.currentRoom.event.type === 'riddle' || gameState.currentRoom.event.type === 'puzzle') && gameState.currentRoom.event.data.options.map((opt: string) => (
                            <button key={opt} onClick={() => gameState.currentRoom.event?.type === 'riddle' ? handleRiddle(opt) : handlePuzzle(opt)} className="bg-emerald-500/30 border border-emerald-500/50 hover:bg-emerald-500/50 text-white px-6 py-3 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-lg">
                              {opt}
                            </button>
                          ))}
                          {gameState.currentRoom.event.type === 'luck' && (
                            <>
                              <button onClick={() => handleLuck(true)} className="bg-emerald-500/30 border border-emerald-500/50 hover:bg-emerald-500/50 text-white px-6 py-3 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2">
                                <Activity className="w-4 h-4" /> 운에 맡기기
                              </button>
                              <button onClick={() => handleLuck(false)} className="bg-white/5 border border-white/10 hover:bg-white/10 text-white/50 px-6 py-3 rounded-xl text-xs font-bold transition-all">
                                거절하기
                              </button>
                            </>
                          )}
                          {gameState.currentRoom.event.type === 'minigame' && (
                            <div className="w-full space-y-4">
                              <div className="relative h-4 bg-black/40 rounded-full overflow-hidden border border-white/10">
                                <motion.div 
                                  className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                                  animate={{ width: `${((gameState.currentRoom.event.data.currentClicks || 0) / gameState.currentRoom.event.data.clicksNeeded) * 100}%` }}
                                />
                              </div>
                              <button 
                                onClick={handleMinigame}
                                className="w-full bg-emerald-500/30 border border-emerald-500/50 hover:bg-emerald-600/50 text-white py-4 rounded-xl font-black italic tracking-tighter uppercase transition-all shadow-xl active:scale-[0.98] flex items-center justify-center gap-3"
                              >
                                ⚡ 온 힘을 다해 밀기!! (연타)
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* Action Card Section */}
                    <div className="mt-8 self-end w-full max-w-sm">
                      <div className="grid grid-cols-2 gap-3">
                        {gameState.currentRoom.enemy && gameState.currentRoom.enemy.hp > 0 ? (
                          <>
                            <button onClick={handleAttack} className="bg-black/80 border border-white/10 rounded-xl text-white py-4 text-[10px] font-bold uppercase hover:bg-zinc-900 transition-all flex flex-col items-center justify-center gap-1 group backdrop-blur-md">
                              <Sword className="w-5 h-5 text-red-500" /> 공격 실행
                            </button>
                            <button onClick={handleDefense} className="bg-black/80 border border-white/10 rounded-xl text-white py-4 text-[10px] font-bold uppercase hover:bg-zinc-900 transition-all flex flex-col items-center justify-center gap-1 group backdrop-blur-md">
                              <Shield className="w-5 h-5 text-cyan-500" /> 방어 태세
                            </button>
                          </>
                        ) : (
                          <button onClick={handleNextRoom} className="col-span-2 bg-black/80 border border-white/10 rounded-xl text-white py-5 text-[11px] font-bold uppercase hover:bg-zinc-900 transition-all flex items-center justify-center gap-2 group backdrop-blur-md">
                            다음으로 진입 <ChevronRight className="w-5 h-5 text-bento-accent group-hover:translate-x-1 transition-transform" />
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            if (gameState.isGameOver) resetGame();
                            else setGameState(prev => ({ ...prev, uiState: UIState.Menu }));
                          }}
                          className="col-span-2 bg-white/[0.05] border border-white/10 rounded-xl text-zinc-400 py-3 text-[9px] font-bold uppercase hover:bg-white/10 transition-all"
                        >
                          {gameState.isGameOver ? "여정 재시작" : "기지 귀환"}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Stats Card - MOBILE ADAPTIVE */}
          <div className="lg:col-span-4 lg:row-span-5 bg-bento-card border border-bento-border rounded-xl p-4 md:p-5 flex flex-col space-y-4 order-3">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-[10px] md:text-[12px] uppercase text-zinc-500 tracking-[1px] font-bold">플레이어 현황</span>
              <span className="font-mono font-bold text-white text-xs md:text-sm">LV. {gameState.player.level}</span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-500 uppercase tracking-tighter">생명력</span>
                  <span className="font-mono text-zinc-200">{gameState.player.hp} / {gameState.player.maxHp}</span>
                </div>
                <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                  <motion.div 
                    className="bg-bento-accent h-full shadow-[0_0_10px_rgba(255,77,77,0.3)]"
                    initial={{ width: '100%' }}
                    animate={{ width: `${(gameState.player.hp / gameState.player.maxHp) * 100}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 bg-white/[0.02] p-3 rounded-lg border border-white/5">
                  <span className="text-[10px] uppercase text-zinc-500 block">전투력</span>
                  <div className="font-mono font-bold text-lg text-white">
                    {gameState.player.atk + (gameState.player.weapon?.value || 0)}
                  </div>
                </div>
                <div className="space-y-1 bg-white/[0.02] p-3 rounded-lg border border-white/5">
                  <span className="text-[10px] uppercase text-zinc-500 block">방어력</span>
                  <div className="font-mono font-bold text-lg text-white">
                    {gameState.player.def + (gameState.player.armor?.value || 0)}
                  </div>
                </div>
              </div>

              {/* Equipment Grid */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase text-zinc-500 block font-bold tracking-widest">장착 아이템</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative group bg-zinc-900/60 border border-white/5 rounded-xl p-2 flex flex-col items-center justify-center min-h-[60px] md:min-h-[75px] hover:border-bento-accent/30 transition-all">
                    <Sword className={`w-3 md:w-4 h-3 md:h-4 mb-1 ${gameState.player.weapon ? 'text-red-500/60' : 'text-zinc-700'}`} />
                    <span className="text-[8px] md:text-[9px] text-zinc-500 font-bold uppercase truncate w-full text-center">
                      {gameState.player.weapon?.name || "무기 슬롯"}
                    </span>
                    {gameState.player.weapon && (
                      <div className="absolute inset-0 bg-red-500/[0.03] rounded-xl border border-red-500/10 pointer-events-none" />
                    )}
                    {/* Tooltip */}
                    {gameState.player.weapon && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black border border-white/10 rounded px-2 py-1 text-[9px] whitespace-nowrap z-[100] shadow-2xl">
                        {gameState.player.weapon.name} (+{gameState.player.weapon.value})
                      </div>
                    )}
                  </div>
                  <div className="relative group bg-zinc-900/60 border border-white/5 rounded-xl p-2 flex flex-col items-center justify-center min-h-[60px] md:min-h-[75px] hover:border-bento-accent/30 transition-all">
                    <Shield className={`w-3 md:w-4 h-3 md:h-4 mb-1 ${gameState.player.armor ? 'text-cyan-500/60' : 'text-zinc-700'}`} />
                    <span className="text-[8px] md:text-[9px] text-zinc-500 font-bold uppercase truncate w-full text-center">
                      {gameState.player.armor?.name || "방어구 슬롯"}
                    </span>
                    {gameState.player.armor && (
                      <div className="absolute inset-0 bg-cyan-500/[0.03] rounded-xl border border-cyan-500/10 pointer-events-none" />
                    )}
                    {/* Tooltip */}
                    {gameState.player.armor && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black border border-white/10 rounded px-2 py-1 text-[9px] whitespace-nowrap z-[100] shadow-2xl">
                        {gameState.player.armor.name} (+{gameState.player.armor.value})
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                <span className="text-[9px] md:text-[11px] font-mono text-bento-gold font-bold tracking-tight">자원 현황</span>
                <span className="text-lg md:text-2xl font-mono font-bold text-bento-gold">{gameState.player.gold}<span className="text-[10px] ml-0.5 opacity-40">G</span></span>
              </div>
            </div>
          </div>

          {/* Inventory Card */}
          <div className="lg:col-span-4 lg:row-span-7 bg-bento-card border border-bento-border rounded-xl p-4 md:p-5 flex flex-col min-h-[300px] order-4">
            <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2">
              <span className="text-[10px] md:text-[12px] uppercase text-zinc-500 tracking-[1px] font-bold">인벤토리 ({gameState.player.inventory.length}/9)</span>
            </div>
            <div className="grid grid-cols-3 gap-2 overflow-y-auto pr-1 flex-1 custom-scrollbar content-start">
              {Array.from({ length: 9 }).map((_, idx) => {
                const item = gameState.player.inventory[idx];
                return (
                  <div key={idx} className="relative group">
                    <button 
                      onClick={() => handleUseItem(idx)}
                      disabled={!item}
                      className={`w-full aspect-square rounded-xl flex items-center justify-center text-xl transition-all relative shrink-0 ${item ? 'bg-white/[0.03] border border-white/5 hover:border-bento-accent hover:scale-[1.05]' : 'bg-black/40 border border-dashed border-white/5 opacity-50'}`}
                    >
                      {item ? (item.type === 'weapon' ? '⚔️' : item.type === 'armor' ? '🛡️' : '🧪') : ''}
                    </button>
                    {item && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black/90 p-2 border border-white/10 rounded text-[9px] whitespace-nowrap z-[100] shadow-2xl backdrop-blur-sm">
                        <div className="font-bold text-bento-accent tracking-tighter truncate max-w-[100px]">{item.name}</div>
                        <div className="opacity-50 text-[8px] uppercase">{item.type.slice(0, 1) === 'w' ? 'Weapon' : item.type.slice(0, 1) === 'a' ? 'Armor' : 'Consumable'}</div>
                        <div className="text-zinc-400 mt-1">Value: +{item.value}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Log Card */}
          <div className="lg:col-span-12 lg:row-span-4 bg-bento-card border border-bento-border rounded-xl p-4 md:p-5 flex flex-col min-h-[160px] md:min-h-[200px] order-5">
            <div className="flex items-center gap-2 mb-3 md:mb-4 border-b border-white/5 pb-2">
              <Activity className="w-3 h-3 text-zinc-600" />
              <span className="text-[9px] md:text-[11px] uppercase text-zinc-600 tracking-[3px] font-bold">심연의 기록</span>
            </div>
            <div ref={logScrollRef} className="flex-1 overflow-y-auto space-y-1.5 md:space-y-2 pr-2 custom-scrollbar font-serif italic text-xs md:text-sm text-zinc-500">
              {gameState.log.map((entry, idx) => (
                <div key={idx} className={`pl-4 relative py-0.5 md:py-1 transition-colors hover:text-zinc-300 ${entry.includes('피해를') && entry.includes('입혔습니다') ? 'text-zinc-300' : (entry.includes('획득') || entry.includes('회복') || entry.includes('구매')) ? 'text-amber-400/60' : entry.includes('입었습니다') ? 'text-red-500/60' : ''}`}>
                  <div className={`absolute left-0 top-0 bottom-0 w-[1.5px] ${entry.includes('입혔습니다') ? 'bg-red-900/40' : entry.includes('획득') ? 'bg-amber-900/40' : entry.includes('입었습니다') ? 'bg-red-500/40' : 'bg-white/5'}`}></div>
                  {entry}
                </div>
              ))}
            </div>
          </div>

        </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.1); }
      `}</style>
    </div>
  );
}
