import { pair, type Book, type Mastery } from './model'

type Seed = [text: string, pos: string, meaning: string, mastery: Mastery, x: number, y: number]
const entries: Seed[] = [
  ['latitude', 'n.', '纬度；自由度', 3, 10, 5],
  ['altitude', 'n.', '高度；海拔', 2, -140, -62],
  ['longitude', 'n.', '经度', 2, 148, -78],
  ['equator', 'n.', '赤道', 1, 285, 4],
  ['meridian', 'n.', '子午线；经线', 0, 150, 114],
  ['horizon', 'n.', '地平线；范围', 3, -18, 145],
  ['zenith', 'n.', '天顶；顶峰', 0, -183, 60],
  ['affect', 'v.', '影响；使感动', 3, -411, -139],
  ['effect', 'n.', '效果；影响', 2, -295, -189],
  ['impact', 'n. / v.', '影响；冲击', 1, -305, -50],
  ['influence', 'n. / v.', '影响；影响力', 2, -476, -20],
  ['outcome', 'n.', '结果；结局', 1, -414, -269],
  ['adapt', 'v.', '适应；改编', 2, 415, -176],
  ['adopt', 'v.', '采用；收养', 0, 550, -119],
  ['adept', 'adj.', '熟练的；擅长的', 1, 518, -268],
  ['elicit', 'v.', '引出；诱出', 0, 474, 68],
  ['illicit', 'adj.', '非法的；不正当的', 1, 592, 136],
  ['explicit', 'adj.', '明确的；直截了当的', 2, 431, 194],
  ['implicit', 'adj.', '含蓄的；暗示的', 3, 552, 289],
  ['serene', 'adj.', '宁静的；平和的', 2, -389, 158],
  ['tranquil', 'adj.', '安静的；平静的', 1, -495, 260],
  ['placid', 'adj.', '平静的；温和的', 0, -265, 271],
  ['fleeting', 'adj.', '短暂的；飞逝的', 1, -129, -255],
  ['ephemeral', 'adj.', '转瞬即逝的', 0, 25, -214],
  ['nuance', 'n.', '细微差别', 0, -100, 321],
  ['resilient', 'adj.', '有韧性的；适应力强的', 1, 207, -272],
  ['quiver', 'v.', '颤抖；抖动', 0, 284, 269],
]
const pairs: [string, string, string?][] = [
  ['latitude', 'altitude', '长得像易混淆'],
  ['latitude', 'longitude', '地理坐标'],
  ['altitude', 'longitude', '易混淆'],
  ['latitude', 'equator', '地理概念'],
  ['longitude', 'meridian', '地理概念'],
  ['longitude', 'equator'],
  ['horizon', 'zenith', '天文术语'],
  ['altitude', 'zenith'],
  ['latitude', 'meridian'],
  ['horizon', 'meridian'],
  ['horizon', 'altitude'],
  ['affect', 'effect', '长得像易混淆'],
  ['affect', 'impact', '近义词'],
  ['affect', 'influence', '近义词'],
  ['impact', 'influence'],
  ['effect', 'outcome', '近义词'],
  ['effect', 'impact'],
  ['affect', 'outcome'],
  ['adapt', 'adopt', '长得像易混淆'],
  ['adapt', 'adept', '长得像易混淆'],
  ['adopt', 'adept'],
  ['elicit', 'illicit', '长得像易混淆'],
  ['elicit', 'explicit'],
  ['explicit', 'implicit', '反义词'],
  ['explicit', 'illicit'],
  ['serene', 'tranquil', '近义词'],
  ['serene', 'placid', '近义词'],
  ['tranquil', 'placid', '近义词'],
  ['fleeting', 'ephemeral', '近义词'],
]
export const seedPositions = new Map(entries.map(([text, , , , x, y]) => [`seed-${text}`, { x, y }]))
const id = (text: string) => `seed-${text}`
export function seedBook(): Book {
  return {
    words: entries.map(([text, pos, meaning, mastery]) => ({
      id: id(text),
      text,
      senses: [{ pos, meaning }],
      mastery,
      phonetic: { latitude: 'ˈlætɪtjuːd', altitude: 'ˈæltɪtjuːd', longitude: 'ˈlɒŋɡɪtjuːd' }[text] ?? '',
      examples: text === 'latitude' ? ['The city lies at a latitude of 40 degrees north.'] : [],
      notes: text === 'latitude' ? '和 longitude 对照记：latitude 是纬度，longitude 是经度。' : '',
    })),
    relations: pairs.map(([left, right, name = '']) => {
      const [a, b] = pair(id(left), id(right))
      return { a, b, name }
    }),
  }
}
