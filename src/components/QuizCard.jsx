import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ChevronLeftIcon, StarIcon, CheckCircleIcon, XCircleIcon } from './Icons';

export default function QuizCard({
  questionSet,
  mode, // 'practice' or 'memorize'
  startIndex = 0,
  onSaveProgress,
  onSaveWrong,
  bookmarkedQuestions,
  onSaveBookmark,
  onQuit
}) {
  const [currentIndex, setCurrentIndex] = useState(startIndex || 0);
  const [sessionAnswers, setSessionAnswers] = useState({}); // { [qId]: submittedAnswerString }
  const [pendingMulti, setPendingMulti] = useState({}); // { [qId]: string[] }
  const [prevProps, setPrevProps] = useState({ questionSet, startIndex });

  const touchRef = useRef(null);
  const contentRef = useRef(null);

  // Reset index and local session state when questionSet or startIndex changes
  if (prevProps.questionSet !== questionSet || prevProps.startIndex !== startIndex) {
    setPrevProps({ questionSet, startIndex });
    setCurrentIndex(startIndex || 0);
    setSessionAnswers({});
    setPendingMulti({});
  }

  // Reset scroll position when switching questions
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [currentIndex]);

  const totalCount = questionSet ? questionSet.length : 0;

  const handleNext = useCallback(() => {
    setCurrentIndex((idx) => (idx < totalCount - 1 ? idx + 1 : idx));
  }, [totalCount]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((idx) => (idx > 0 ? idx - 1 : idx));
  }, []);

  // Keyboard ArrowLeft / ArrowRight navigation
  useEffect(() => {
    if (totalCount === 0) return undefined;

    const onKeyDown = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalCount, handleNext, handlePrev]);

  const currentQuestion = totalCount > 0 ? questionSet[currentIndex] : null;

  const optionEntries = useMemo(() => {
    if (!currentQuestion?.options) return [];
    return Object.entries(currentQuestion.options).filter(([, value]) => Boolean(value));
  }, [currentQuestion]);

  const onTouchStart = useCallback((e) => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    touchRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  }, []);

  const onTouchEnd = useCallback((e) => {
    const start = touchRef.current;
    touchRef.current = null;
    const t = e.changedTouches && e.changedTouches[0];
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  }, [handleNext, handlePrev]);

  if (!currentQuestion) {
    return (
      <div className="tab-view fade-in">
        <header className="ios-header">
          <div className="ios-header-row">
            <h1 className="ios-header-title">练习</h1>
            <button
              type="button"
              className="ios-badge ios-badge-blue"
              onClick={onQuit}
              style={{ border: 'none', cursor: 'pointer' }}
            >
              返回
            </button>
          </div>
        </header>
        <div
          className="ios-content"
          style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50%' }}
        >
          <p style={{ color: 'var(--text-secondary)' }}>没有可练习的题目</p>
        </div>
      </div>
    );
  }

  const isMulti =
    currentQuestion.type === 'multi' ||
    (currentQuestion.answer && currentQuestion.answer.length > 1);
  const bookmarked = Boolean(bookmarkedQuestions[currentQuestion.id]);
  const chosen = sessionAnswers[currentQuestion.id] || null;
  const pendingSelected = pendingMulti[currentQuestion.id] || [];

  const submitAnswer = (answerStr) => {
    setSessionAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: answerStr
    }));

    onSaveProgress(currentQuestion.id);

    if (answerStr !== currentQuestion.answer) {
      onSaveWrong(currentQuestion.id, true);
    }
  };

  const handleOptionClick = (optionKey) => {
    if (mode === 'memorize' || chosen !== null) return;

    if (isMulti) {
      setPendingMulti((prev) => {
        const cur = prev[currentQuestion.id] || [];
        const next = cur.includes(optionKey)
          ? cur.filter((k) => k !== optionKey)
          : [...cur, optionKey].sort();
        return { ...prev, [currentQuestion.id]: next };
      });
      return;
    }

    submitAnswer(optionKey);
  };

  const handleSubmitMulti = () => {
    if (!isMulti || chosen !== null || pendingSelected.length === 0) return;
    submitAnswer([...pendingSelected].sort().join(''));
  };

  const getTypeBadge = (q) => {
    if (q.type === 'multi') return <span className="ios-badge ios-badge-orange">多选题</span>;
    if (q.type === 'judge') return <span className="ios-badge ios-badge-green">判断题</span>;
    return <span className="ios-badge ios-badge-blue">单选题</span>;
  };

  const progressPercent = ((currentIndex + 1) / totalCount) * 100;
  const isChosenCorrect = chosen !== null && chosen === currentQuestion.answer;

  return (
    <div className="tab-view fade-in" style={{ height: '100%' }}>
      <header className="ios-header">
        <div className="ios-header-row" style={{ minHeight: '30px' }}>
          <button
            type="button"
            onClick={onQuit}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--ios-blue)',
              fontSize: '16px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
              padding: '4px 6px 4px 0',
              minWidth: '64px'
            }}
          >
            <ChevronLeftIcon size={20} strokeWidth={2.2} />
            <span>返回</span>
          </button>

          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {mode === 'memorize' ? '背题模式' : '练习模式'}
          </h2>

          <button
            type="button"
            onClick={() => onSaveBookmark(currentQuestion.id)}
            aria-label={bookmarked ? '取消收藏' : '收藏本题'}
            style={{
              background: 'transparent',
              border: 'none',
              color: bookmarked ? '#FF9500' : 'var(--text-tertiary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              padding: '4px 0 4px 6px',
              minWidth: '64px'
            }}
          >
            <StarIcon size={21} filled={bookmarked} />
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div style={{ padding: '10px 16px 2px 16px' }}>
        <div
          className="tabular-nums"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--text-secondary)',
            fontWeight: 600,
            marginBottom: '5px'
          }}
        >
          <span>
            第 {currentIndex + 1} / {totalCount} 题
          </span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="quiz-progress-bar" style={{ height: '4px', margin: 0 }}>
          <div className="quiz-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div
        ref={contentRef}
        className="ios-content"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '96px' }}
      >
        {/* Main Question Card */}
        <div className="ios-card" style={{ margin: 0, padding: '20px' }}>
          {/* Meta Tags */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '14px'
            }}
          >
            <span
              style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: 1,
                minWidth: 0
              }}
            >
              {currentQuestion.chapter}
            </span>
            {getTypeBadge(currentQuestion)}
          </div>

          {/* Question Stem */}
          <div
            style={{
              fontSize: '17px',
              fontWeight: 600,
              lineHeight: 1.55,
              color: 'var(--text-primary)',
              marginBottom: isMulti && mode === 'practice' && chosen === null ? '8px' : '20px',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {currentQuestion.stem}
          </div>

          {isMulti && mode === 'practice' && chosen === null && (
            <div
              style={{
                fontSize: '12px',
                color: 'var(--ios-orange)',
                fontWeight: 500,
                marginBottom: '16px'
              }}
            >
              多选题 · 选择全部正确项后确认提交
            </div>
          )}

          {/* Optional Image */}
          {currentQuestion.image && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                marginBottom: '20px',
                borderRadius: '12px',
                overflow: 'hidden',
                backgroundColor: 'var(--bg-secondary)',
                border: '0.5px solid var(--border-color)',
                padding: '8px'
              }}
            >
              <img
                src={currentQuestion.image}
                alt="题目配图"
                style={{ maxWidth: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '8px' }}
              />
            </div>
          )}

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {optionEntries.map(([key, value]) => {
              const isCorrectKey = currentQuestion.answer.includes(key);
              let optionClass = 'quiz-option';

              if (mode === 'memorize') {
                if (isCorrectKey) {
                  optionClass += ' correct';
                }
              } else if (chosen !== null) {
                const userPickedKey = chosen.includes(key);
                if (isCorrectKey) {
                  optionClass += ' correct';
                } else if (userPickedKey) {
                  optionClass += ' incorrect';
                }
              } else if (isMulti && pendingSelected.includes(key)) {
                optionClass += ' selected';
              }

              return (
                <div
                  key={key}
                  className={optionClass}
                  role="button"
                  tabIndex={0}
                  style={{ marginBottom: 0 }}
                  onClick={() => handleOptionClick(key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOptionClick(key);
                    }
                  }}
                >
                  <div className={`quiz-option-letter ${isMulti ? 'multi-box' : ''}`}>{key}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>{value}</div>
                </div>
              );
            })}
          </div>

          {/* Multi-choice Result Verdict Banner */}
          {mode === 'practice' && isMulti && chosen !== null && (
            <div
              style={{
                marginTop: '14px',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: isChosenCorrect
                  ? 'rgba(52, 199, 89, 0.12)'
                  : 'rgba(255, 59, 48, 0.12)',
                color: isChosenCorrect ? 'var(--ios-green)' : 'var(--ios-red)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                {isChosenCorrect ? (
                  <CheckCircleIcon size={16} />
                ) : (
                  <XCircleIcon size={16} />
                )}
                <span>
                  {isChosenCorrect ? '回答正确' : `回答错误（你的选择：${chosen}）`}
                </span>
              </span>
              <span className="tabular-nums" style={{ flexShrink: 0 }}>
                正确答案：{currentQuestion.answer}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Action Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '12px 16px calc(12px + var(--safe-bottom)) 16px',
          background: 'linear-gradient(to top, var(--bg-system) 75%, transparent)',
          display: 'flex',
          gap: '12px',
          zIndex: 10
        }}
      >
        <button
          type="button"
          className="ios-btn ios-btn-secondary"
          style={{ flex: 1, padding: '12px', opacity: currentIndex === 0 ? 0.45 : 1 }}
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          上一题
        </button>

        {mode === 'practice' && chosen === null ? (
          isMulti && pendingSelected.length > 0 ? (
            <button
              type="button"
              className="ios-btn ios-btn-primary"
              style={{ flex: 2, padding: '12px' }}
              onClick={handleSubmitMulti}
            >
              确认提交 ({pendingSelected.join('')})
            </button>
          ) : (
            <button
              type="button"
              className="ios-btn ios-btn-primary"
              style={{ flex: 2, padding: '12px' }}
              onClick={() => submitAnswer(currentQuestion.answer)}
            >
              查看答案
            </button>
          )
        ) : (
          <button
            type="button"
            className="ios-btn ios-btn-primary"
            style={{
              flex: 2,
              padding: '12px',
              opacity: currentIndex === totalCount - 1 ? 0.45 : 1
            }}
            onClick={handleNext}
            disabled={currentIndex === totalCount - 1}
          >
            下一题
          </button>
        )}
      </div>
    </div>
  );
}
