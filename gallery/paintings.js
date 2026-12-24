import { CATALOGUE } from './catalogue.js?v=20261224b';

// The reader follows the date of each work. The two walls have a different
// order to pair colour, format and sight lines across the gallery.
const hangings = [
  {
    name: 'Song Painting', years: '1000–1279', finish: 'song',
    outer: ['earlyspring', 'qin', 'travelers', 'rainstorm', 'persimmons', 'finches'],
    inner: ['hare', 'pines', 'ink', 'loquats']
  },
  {
    name: 'The Gothic Age', years: '1279–1400', finish: 'gothic',
    outer: ['duccio', 'wilton', 'rucellai', 'lament', 'gentlemen', 'annunciation'],
    inner: ['judas', 'trinita', 'nativity', 'presentation']
  },
  {
    name: 'The Renaissance', years: '1400–1600', finish: 'renaissance',
    outer: ['mona', 'venus', 'arnolfini', 'athens', 'adam', 'hunters'],
    inner: ['ermine', 'durer', 'supper', 'garden']
  },
  {
    name: 'The Baroque', years: '1600–1700', finish: 'baroque',
    outer: ['pearl', 'meninas', 'watch', 'milkmaid', 'emmaus', 'goldfinch'],
    inner: ['rembrandt', 'artemisia', 'jahangir', 'cavalier']
  },
  {
    name: 'The Enlightenment', years: '1700–1800', finish: 'enlightenment',
    outer: ['reader', 'orrery', 'blueboy', 'parasol1777', 'cythera', 'horatii'],
    inner: ['strawhat', 'swing', 'mason', 'marat']
  },
  {
    name: 'The Romantic Age', years: '1800–1850', finish: 'romantic',
    outer: ['wanderer', 'temeraire', 'liberty', 'steam', 'hay-wain', 'third-may'],
    inner: ['napoleon', 'monk', 'raft', 'tiger']
  },
  {
    name: 'Impressionism', years: '1850–1886', finish: 'impressionism',
    outer: ['parasol', 'impression', 'ballet', 'sunday', 'paris', 'bar'],
    inner: ['cradle', 'moulin', 'ophelia', 'whistler']
  },
  {
    name: 'Post-Impressionism', years: '1886–1900', finish: 'post',
    outer: ['cafe', 'starry', 'scream', 'gypsy', 'cards', 'lily-pond'],
    inner: ['sunflowers', 'self-portrait', 'tahiti', 'lakeside']
  },
  {
    name: 'Early Modernism', years: '1900–1930', finish: 'modern',
    outer: ['kiss', 'dream', 'swan', 'dance', 'physalis', 'mondrian'],
    inner: ['horse', 'bharat', 'composition', 'railroad']
  },
  {
    name: 'Midcentury Art', years: '1930–1950', finish: 'midcentury',
    outer: ['shergil', 'nighthawks', 'viaduct', 'boogie', 'gas', 'interior'],
    inner: ['american', 'newyork', 'stone', 'thunder']
  }
];

export const PERIODS = hangings.map(period=>{
  const ids=new Set([...period.outer,...period.inner]);
  return {...period,works:CATALOGUE.filter(work=>ids.has(work.id))};
});
