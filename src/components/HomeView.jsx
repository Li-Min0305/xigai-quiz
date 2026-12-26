import { useState, useMemo, useCallback, memo } from 'react';
import {
  CHAPTERS,
  CHAPTER_MAP,
  TYPE_GROUPS,
  TOTAL_QUESTIONS,
  getSessionDisplayName
} from '../data/questionIndex';
import { ChevronRightIcon, ShuffleIcon } from './Icons';
import ActionSheet from './ActionSheet';

const ChapterRow = memo(function ChapterRow({ chapter, done, onSelect }) {
  const isComplete = chapter.total > 0 && done >= chapter.total;
  const percent = chapter.total > 0 ? Math.min(100, (done / chapter.total) * 100) : 0;

  return (
    <div
      className="ios-list-item"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(chapter.name)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(chapter.name);
        }
      }}
    >
      <div
        className="ios-list-item-title"
        style={{ display: 'flex', flexDirection: 'column', gap: '5px', minWidth: 0 }}
      >
        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <span style={{ color: 'var(--ios-blue)', marginRight: '5px', fontWeight: 600 }}>
            {chapter.prefix}
          </span>
          {chapter.title ? (
            <span style={{ color: 'var(--text-primary)' }}>· {chapter.title}</span>
          ) : null}
        </div>
        <div
          className="chapter-mini-bar"
          style={{
            height: '2px',
            width: '100%',
            backgroundColor: 'var(--border-card)',
            borderRadius: '1px',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${percent}%`,
              backgroundColor: isComplete ? 'var(--ios-green)' : 'var(--ios-blue)',
              borderRadius: '1px',
              transition: 'width 200ms ease'
            }}
          />
        </div>
      </div>

      <div className="ios-list-item-meta" style={{ flexShrink: 0 }}>
        <span
          className="tabular-nums"
          style={{
            fontSize: '12px',
            fontWeight: 600,
            color: isComplete ? 'var(--ios-green)' : 'var(--text-secondary)'
          }}
        >
          {done}/{chapter.total}
        </span>
        <span style={{ color: 'var(--ios-light-gray)', display: 'inline-flex', alignItems: 'center' }}>
          <ChevronRightIcon size={15} />
        </span>
      </div>
    </div>
  );
});

export default function HomeView({
  progress,
  wrongQuestions,
  bookmarkedQuestions,
  onSelectChapter
}) {
  const [selectedChapterForMenu, setSelectedChapterForMenu] = useState(null);

  // Single-pass aggregation over precomputed CHAPTERS
  const { chapterDoneMap, typeDoneMap, doneQuestions } = useMemo(() => {
    const chDone = {};
    const tDone = { single: 0, multi: 0, judge: 0 };
    let totalDone = 0;

    for (let i = 0; i < CHAPTERS.length; i += 1) {
      const ch = CHAPTERS[i];
      let count = 0;
      const list = ch.questions;
      for (let j = 0; j < list.length; j += 1) {
        const q = list[j];
        if (progress[q.id]) {
          count += 1;
          totalDone += 1;
          if (tDone[q.type] !== undefined) {
            tDone[q.type] += 1;
          }
        }
      }
      chDone[ch.name] = count;
    }

    return { chapterDoneMap: chDone, typeDoneMap: tDone, doneQuestions: totalDone };
  }, [progress]);

  const wrongCount = useMemo(() => Object.keys(wrongQuestions).length, [wrongQuestions]);
  const bookmarkCount = useMemo(
    () => Object.keys(bookmarkedQuestions).length,
    [bookmarkedQuestions]
  );
  const overallPercent = TOTAL_QUESTIONS > 0
    ? Math.round((doneQuestions / TOTAL_QUESTIONS) * 100)
    : 0;

  const handleChapterClick = useCallback((chapterName) => {
    setSelectedChapterForMenu(chapterName);
  }, []);

  const handleCloseMenu = useCallback(() => {
    setSelectedChapterForMenu(null);
  }, []);

  const handleStartMode = useCallback((mode, startIndex = 0) => {
    if (!selectedChapterForMenu) return;
    onSelectChapter(selectedChapterForMenu, mode, startIndex);
    setSelectedChapterForMenu(null);
  }, [selectedChapterForMenu, onSelectChapter]);

  const menuState = useMemo(() => {
    if (!selectedChapterForMenu) {
      return { title: '', doneInCh: 0, totalInCh: 0, firstUnansweredIndex: 0 };
    }

    const list = selectedChapterForMenu.startsWith('__type__:')
      ? TYPE_GROUPS.find((g) => g.key === selectedChapterForMenu)?.questions || []
      : CHAPTER_MAP[selectedChapterForMenu] || [];

    let doneInCh = 0;
    let firstUnansweredIndex = -1;
    for (let i = 0; i < list.length; i += 1) {
      if (progress[list[i].id]) {
        doneInCh += 1;
      } else if (firstUnansweredIndex === -1) {
        firstUnansweredIndex = i;
      }
    }

    return {
      title: getSessionDisplayName(selectedChapterForMenu),
      doneInCh,
      totalInCh: list.length,
      firstUnansweredIndex: firstUnansweredIndex === -1 ? 0 : firstUnansweredIndex
    };
  }, [selectedChapterForMenu, progress]);

  const sheetActions = useMemo(() => {
    if (!selectedChapterForMenu) return [];

    const hasPartialProgress =
      menuState.doneInCh > 0 && menuState.doneInCh < menuState.totalInCh;

    if (hasPartialProgress) {
      return [
        {
          label: '接着上次刷',
          sublabel: `从第 ${menuState.firstUnansweredIndex + 1} 题继续`,
          variant: 'primary',
          onClick: () => handleStartMode('practice', menuState.firstUnansweredIndex)
        },
        {
          label: '重新顺序练习',
          sublabel: '从第 1 题开始',
          variant: 'secondary',
          onClick: () => handleStartMode('practice', 0)
        },
        {
          label: '背题模式',
          sublabel: '直接显示正确答案',
          variant: 'success',
          onClick: () => handleStartMode('memorize', 0)
        },
        {
          label: '取消',
          variant: 'cancel',
          onClick: handleCloseMenu
        }
      ];
    }

    return [
      {
        label: '顺序练习',
        sublabel: '从第 1 题开始',
        variant: 'primary',
        onClick: () => handleStartMode('practice', 0)
      },
      {
        label: '背题模式',
        sublabel: '直接显示正确答案',
        variant: 'success',
        onClick: () => handleStartMode('memorize', 0)
      },
      {
        label: '取消',
        variant: 'cancel',
        onClick: handleCloseMenu
      }
    ];
  }, [selectedChapterForMenu, menuState, handleStartMode, handleCloseMenu]);

  return (
    <div className="tab-view fade-in">
      <header className="ios-header">
        <div className="ios-header-row">
          <div>
            <span className="ios-header-subtitle">习近平新时代中国特色社会主义思想概论</span>
            <h1 className="ios-header-title">习概刷题</h1>
          </div>
        </div>
      </header>

      <div className="ios-content">
        {/* Primary KPI Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '12px',
            marginBottom: '12px'
          }}
        >
          <div className="ios-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                已刷进度
              </span>
              <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--ios-blue)', fontWeight: 600 }}>
                {overallPercent}%
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span
                className="tabular-nums"
                style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.15 }}
              >
                {doneQuestions}
              </span>
              <span className="tabular-nums" style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>
                / {TOTAL_QUESTIONS}
              </span>
            </div>
            <div className="quiz-progress-bar" style={{ margin: '6px 0 0 0', height: '4px' }}>
              <div
                className="quiz-progress-fill"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>

          <div className="ios-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              待挑战错题
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span
                className="tabular-nums"
                style={{
                  fontSize: '26px',
                  fontWeight: 700,
                  letterSpacing: '-0.5px',
                  lineHeight: 1.15,
                  color: wrongCount > 0 ? 'var(--ios-red)' : 'var(--text-primary)'
                }}
              >
                {wrongCount}
              </span>
              <span style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>道题</span>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
              {wrongCount > 0 ? '建议及时复盘巩固' : '当前无待巩固错题'}
            </span>
          </div>
        </div>

        {/* Summary Strip */}
        <div
          className="ios-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '12px 16px',
            marginBottom: '16px'
          }}
        >
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: '2px' }}>
              收藏题目
            </span>
            <span
              className="tabular-nums"
              style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}
            >
              {bookmarkCount}
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-tertiary)', marginLeft: '3px' }}>
                题
              </span>
            </span>
          </div>
          <div style={{ width: '0.5px', height: '28px', backgroundColor: 'var(--border-color)' }} />
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: '2px' }}>
              题库总计
            </span>
            <span
              className="tabular-nums"
              style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}
            >
              {CHAPTERS.length}
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-tertiary)', marginLeft: '3px' }}>
                套专题
              </span>
            </span>
          </div>
        </div>

        {/* Quick Start CTA */}
        <button
          type="button"
          className="ios-btn ios-btn-primary"
          style={{ marginBottom: '12px', gap: '8px' }}
          onClick={() => onSelectChapter('__all__', 'practice', 0)}
        >
          <ShuffleIcon size={18} strokeWidth={2} />
          <span>随机快速刷 20 题</span>
        </button>

        {/* Type-based Practice Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginBottom: '22px'
          }}
        >
          {TYPE_GROUPS.map((tg) => {
            const doneT = typeDoneMap[tg.type] || 0;
            const percentT = tg.total > 0 ? Math.min(100, (doneT / tg.total) * 100) : 0;
            const barColor =
              tg.type === 'multi'
                ? 'var(--ios-orange)'
                : tg.type === 'judge'
                ? 'var(--ios-green)'
                : 'var(--ios-blue)';

            return (
              <button
                key={tg.key}
                type="button"
                className="ios-card clickable"
                onClick={() => handleChapterClick(tg.key)}
                style={{
                  margin: 0,
                  padding: '12px 10px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '7px',
                  width: '100%'
                }}
              >
                <span className={`ios-badge ${tg.badgeClass}`} style={{ fontSize: '12px' }}>
                  {tg.label}
                </span>
                <span
                  className="tabular-nums"
                  style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}
                >
                  {doneT} / {tg.total}
                </span>
                <div
                  style={{
                    width: '100%',
                    height: '2px',
                    backgroundColor: 'var(--border-card)',
                    borderRadius: '1px',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${percentT}%`,
                      backgroundColor: barColor,
                      borderRadius: '1px',
                      transition: 'width 200ms ease'
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Chapters Directory Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
            padding: '0 4px'
          }}
        >
          <h2 style={{ fontSize: '17px', fontWeight: 600 }}>章节目录</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>点击选择模式</span>
        </div>

        {/* Chapters List */}
        <div className="ios-list">
          {CHAPTERS.map((ch) => (
            <ChapterRow
              key={ch.name}
              chapter={ch}
              done={chapterDoneMap[ch.name] || 0}
              onSelect={handleChapterClick}
            />
          ))}
        </div>
      </div>

      <ActionSheet
        open={Boolean(selectedChapterForMenu)}
        onClose={handleCloseMenu}
        title="选择刷题模式"
        subtitle={menuState.title}
        actions={sheetActions}
      />
    </div>
  );
}
