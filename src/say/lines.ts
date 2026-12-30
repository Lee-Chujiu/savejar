import type { SkyKind } from '../sky/skyTypes';
import type { AppLanguage } from '../types/savings';

const ANYTIME_ZH = [
  '存一点是一点，罐子不催你',
  '慢慢攒，心愿不会跑',
  '省下那杯没喝的奶茶，刚好丢进罐里',
  '攒够了再买，拆箱那天才踏实',
  '今天往里放一点，明天心里就宽一点',
  '不用一次塞满，细水长流最耐看',
  '小钱聚在一块儿，也能撑起大底气',
  '记账看过去，攒罐看以后',
  '日子慢慢过，罐子慢慢沉',
];

const ANYTIME_EN = [
  'No rush — a little at a time still fills the jar.',
  'Small drops today make tomorrow feel lighter.',
  'Skipped a coffee? Drop the change in here.',
  'Save first, buy later — it feels much better.',
  'Your ledger tracks the past; your jars hold what comes next.',
  'Quiet habits add up faster than you expect.',
];

const WEATHER_DAY_ZH: Record<SkyKind, string[]> = {
  sun: ['窗外天真好，出门散步不花钱，顺手存一笔', '太阳晒到书桌边了，罐子看着都暖洋洋的'],
  cloud: ['云慢慢飘着，攒钱也照自己的节奏来', '不晒不冷的好天气，今天也离目标近一点'],
  gray: ['阴天正适合安安静静翻一翻自己的小金库', '窗外淡淡的，罐子里的底气一点不淡'],
  drizzle: ['窗外飘着细雨，少点一顿外卖，零头放罐里', '下雨天宅在屋里最省钱，罐子替你开心'],
  rain: ['雨下得不小，乖乖待在屋里，省下的钱留给心愿', '听着窗外的雨声，往罐子里投一枚硬币听个响'],
  storm: ['外头在打雷呢，别乱出门，顺手给罐子添点底气', '雷雨天守好门窗，也守好自己的小金库'],
  snow: ['窗外下雪啦，罐子里攒的暖意比屋里还足', '雪慢慢落下来，存钱罐也一点点堆厚'],
  fog: ['外面起雾了，未来的事虽模糊，手头的底气很清晰', '雾蒙蒙的天气，先把眼前的每一小笔攒踏实'],
  wind: ['今天风不小，出门披件外套，钱袋也捂紧点', '风吹得树叶沙沙响，罐子稳稳压在桌角'],
  hot: ['外面热得发烫，自己泡杯凉茶，省下那杯冰饮钱', '大热天懒得出门逛街，不知不觉又省了一笔'],
};

const WEATHER_NIGHT_ZH: Record<SkyKind, string[]> = {
  sun: ['今晚月色不错，忙完一天给罐子收个尾吧'],
  cloud: ['夜里安安静静，罐子又比昨天沉了一点点'],
  gray: ['灯亮了，把今天省下的零头收进罐里再睡'],
  drizzle: ['夜里下着小雨，屋里暖暖的，记一笔踏实睡'],
  rain: ['雨夜最容易刷手机下单，先来给罐子添一笔'],
  storm: ['外头雷声隆隆，窝在屋里看看自己攒下的底气'],
  snow: ['雪夜安静，给明天的心愿留一点暖意'],
  fog: ['夜雾起来了，早点歇着，攒钱的事明天继续'],
  wind: ['晚风呼呼吹，屋里的小存钱罐稳稳当当'],
  hot: ['夏夜吹着小风，克制住宵夜冲动就是胜利'],
};

const WEATHER_DAY_EN: Record<SkyKind, string[]> = {
  sun: ['Bright day out — a free walk and a small drop for later.'],
  cloud: ['Soft clouds outside. Keep saving at your own easy pace.'],
  gray: ['Quiet overcast day — nice time to check on your jars.'],
  drizzle: ['Light rain on the glass. Staying in saves a little extra.'],
  rain: ['Rainy day indoors — tuck what you did not spend into a jar.'],
  storm: ['Thunder outside. Stay cozy and add a bit to your safety fund.'],
  snow: ['Snow drifting past the window, steady warmth inside the jar.'],
  fog: ['Misty morning out there, clear goals right here on your desk.'],
  wind: ['Windy day — button your coat and keep your budget snug too.'],
  hot: ['Too hot to wander shops — brew iced tea and pocket the change.'],
};

const WEATHER_NIGHT_EN: Record<SkyKind, string[]> = {
  sun: ['Clear night outside. Drop today’s spare change before bed.'],
  cloud: ['Quiet evening. The jar feels a tiny bit heavier tonight.'],
  gray: ['Lamp is on — a calm moment to close out the day.'],
  drizzle: ['Soft night rain. Stay cozy and skip the late-night cart.'],
  rain: ['Rainy nights love impulse buys — drop it in the jar instead.'],
  storm: ['Storm rolling past. Good night to feel glad for a rainy-day jar.'],
  snow: ['Quiet snowy night — warm wishes waiting in the glass.'],
  fog: ['Night mist settling in. Rest well, save a little more tomorrow.'],
  wind: ['Breezy night outside, steady little jars on the desk.'],
  hot: ['Warm night air — skipping late delivery counts as a win.'],
};

export function pickHomeSay(params: {
  totalSaved: number;
  completedCount: number;
  activeCount: number;
  weatherKind?: SkyKind;
  isNight?: boolean;
  lang?: AppLanguage;
  now?: Date;
}): string {
  const lang = params.lang ?? 'zh';
  const now = params.now ?? new Date();
  const daySeed =
    now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();

  if (params.activeCount === 0 && params.completedCount === 0) {
    return lang === 'en'
      ? 'Your desk is clear — place your first savings jar here.'
      : '桌面还空着，先摆上第一只存钱罐吧';
  }

  if (params.weatherKind) {
    const pool =
      lang === 'en'
        ? params.isNight
          ? WEATHER_NIGHT_EN[params.weatherKind]
          : WEATHER_DAY_EN[params.weatherKind]
        : params.isNight
          ? WEATHER_NIGHT_ZH[params.weatherKind]
          : WEATHER_DAY_ZH[params.weatherKind];
    if (pool && pool.length > 0) {
      return pool[daySeed % pool.length];
    }
  }

  if (params.completedCount > 0 && daySeed % 3 === 0) {
    return lang === 'en'
      ? `${params.completedCount} wish${params.completedCount > 1 ? 'es' : ''} already funded — well done.`
      : `已经有 ${params.completedCount} 个心愿攒够了，干得真漂亮`;
  }

  const list = lang === 'en' ? ANYTIME_EN : ANYTIME_ZH;
  return list[daySeed % list.length];
}
