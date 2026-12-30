// 像放在书桌边的存钱罐轻轻说话：短、平、暖，不催人、不说教。

const ANYTIME_LINES = [
  '存一点是一点，罐子不催你',
  '慢慢攒，心愿不会跑',
  '省下那杯没喝的奶茶，刚好丢进罐里',
  '攒够了再买，拆箱那天才踏实',
  '今天往里放一点，明天心里就宽一点',
  '不用一次塞满，细水长流最耐看',
  '给未来的自己，留一张小纸条',
  '小钱聚在一块儿，也能撑起大底气',
  '记账看过去，攒罐看以后',
  '手头宽裕一点，风吹过来也不慌',
  '每一次克制冲动，都会在罐子里留下回音',
  '日子慢慢过，罐子慢慢沉',
];

const MORNING_LINES = [
  '早，新的一天，顺手看看手头的罐子',
  '早，先好好吃早饭，攒钱的事慢慢来',
  '早，今天也有值得留给以后的小确幸',
];

const AFTERNOON_LINES = [
  '下午犯困想点外卖？先看一眼心愿罐再决定',
  '午后正好，记一笔零钱进去听个响',
  '一天过半，罐子也在安静等你',
];

const EVENING_LINES = [
  '忙了一天，把今天省下的零头收进罐里吧',
  '灯亮了，今天的账收个尾，心里踏实',
  '夜里最容易冲动下单，先来给罐子添一笔',
];

export function pickHomeSay(params: {
  totalSaved: number;
  completedCount: number;
  activeCount: number;
  now?: Date;
}): string {
  const now = params.now ?? new Date();
  const daySeed =
    now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();

  if (params.activeCount === 0 && params.completedCount === 0) {
    return '桌面还空着，先摆上第一只存钱罐吧';
  }
  if (params.completedCount > 0 && daySeed % 3 === 0) {
    return `已经有 ${params.completedCount} 个心愿攒够了，干得真漂亮`;
  }

  const hour = now.getHours();
  const clockPool =
    hour < 11 ? MORNING_LINES : hour < 18 ? AFTERNOON_LINES : EVENING_LINES;
  const combined = [...clockPool, ...ANYTIME_LINES];
  return combined[daySeed % combined.length];
}
