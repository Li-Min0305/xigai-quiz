import questionsData from './questions.json';

export const QUESTIONS = questionsData;
export const TOTAL_QUESTIONS = questionsData.length;

export const QUESTION_BY_ID = Object.create(null);
export const CHAPTER_MAP = Object.create(null);
export const CHAPTERS = [];

const singleQuestions = [];
const multiQuestions = [];
const judgeQuestions = [];

export const SEARCH_INDEX = new Array(questionsData.length);

for (let i = 0; i < questionsData.length; i += 1) {
  const q = questionsData[i];
  QUESTION_BY_ID[q.id] = q;

  let chList = CHAPTER_MAP[q.chapter];
  if (!chList) {
    chList = [];
    CHAPTER_MAP[q.chapter] = chList;
    const sepIdx = q.chapter.indexOf(' · ');
    const prefix = sepIdx !== -1 ? q.chapter.slice(0, sepIdx) : q.chapter;
    const title = sepIdx !== -1 ? q.chapter.slice(sepIdx + 3) : '';
    CHAPTERS.push({
      name: q.chapter,
      prefix,
      title,
      questions: chList,
      total: 0,
    });
  }
  chList.push(q);

  if (q.type === 'single') {
    singleQuestions.push(q);
  } else if (q.type === 'multi') {
    multiQuestions.push(q);
  } else if (q.type === 'judge') {
    judgeQuestions.push(q);
  }

  const optionsText = q.options ? Object.values(q.options).join(' ') : '';
  SEARCH_INDEX[i] = {
    question: q,
    text: `${q.stem || ''} ${optionsText} ${q.chapter || ''}`.toLowerCase(),
  };
}

for (let i = 0; i < CHAPTERS.length; i += 1) {
  CHAPTERS[i].total = CHAPTERS[i].questions.length;
}

export const TYPE_GROUPS = [
  {
    key: '__type__:single',
    type: 'single',
    label: '单选题',
    badgeClass: 'ios-badge-blue',
    questions: singleQuestions,
    total: singleQuestions.length,
  },
  {
    key: '__type__:multi',
    type: 'multi',
    label: '多选题',
    badgeClass: 'ios-badge-orange',
    questions: multiQuestions,
    total: multiQuestions.length,
  },
  {
    key: '__type__:judge',
    type: 'judge',
    label: '判断题',
    badgeClass: 'ios-badge-green',
    questions: judgeQuestions,
    total: judgeQuestions.length,
  },
];

/**
 * Unbiased Fisher-Yates partial shuffle in O(count).
 * Never mutates the input array.
 */
export function sampleRandomQuestions(list, count) {
  const n = list.length;
  if (n === 0 || count <= 0) return [];
  const k = Math.min(count, n);
  const copy = list.slice();
  for (let i = 0; i < k; i += 1) {
    const j = i + Math.floor(Math.random() * (n - i));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, k);
}

export function getSessionDisplayName(chapterName) {
  if (chapterName === '__all__') return '随机快速刷题';
  if (chapterName === '__type__:single') return '题型专项 · 单选题';
  if (chapterName === '__type__:multi') return '题型专项 · 多选题';
  if (chapterName === '__type__:judge') return '题型专项 · 判断题';
  return chapterName || '';
}
