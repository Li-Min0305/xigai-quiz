import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { sampleRandomQuestions } from '../data/questionIndex';
import {
  TimerIcon,
  RefreshIcon,
  GridIcon,
  CheckCircleIcon,
  XCircleIcon,
  InfoIcon
} from './Icons';
import ActionSheet from './ActionSheet';

const EXAM_SIZES = [20, 50, 100];

const formatTime = (seconds) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function ExamView({
  questions,
  onSaveWrong,
  onSaveProgress,
  onBatchSaveExamResult,
  onExamActiveChange
}) {
  const [examActive, setExamActive] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [examSize, setExamSize] = useState(20);
  const [examQuestions, setExamQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showGridDrawer, setShowGridDrawer] = useState(false);
  const [showQuitSheet, setShowQuitSheet] = useState(false);
  const [showSubmitSheet, setShowSubmitSheet] = useState(false);
  const [wasAutoSubmitted, setWasAutoSubmitted] = useState(false);
  const [resultFilter, setResultFilter] = useState('all'); // 'all' | 'wrong'

  const timerRef = useRef(null);
  const contentRef = useRef(null);
  const touchRef = useRef(null);
  const examQuestionsRef = useRef(examQuestions);
  const userAnswersRef = useRef(userAnswers);
  const timeLeftRef = useRef(timeLeft);
  const callbacksRef = useRef({ onBatchSaveExamResult, onSaveProgress, onSaveWrong });

  useEffect(() => {
    examQuestionsRef.current = examQuestions;
  }, [examQuestions]);

  useEffect(() => {
    userAnswersRef.current = userAnswers;
  }, [userAnswers]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    callbacksRef.current = { onBatchSaveExamResult, onSaveProgress, onSaveWrong };
  }, [onBatchSaveExamResult, onSaveProgress, onSaveWrong]);

  // Notify parent of active state changes
  useEffect(() => {
    if (onExamActiveChange) {
      onExamActiveChange(examActive);
    }
  }, [examActive, onExamActiveChange]);

  // Reset scroll position when navigating between questions
  useEffect(() => {
    if (examActive && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [activeIdx, examActive]);

  const submitExam = useCallback((auto = false) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const currentQuestions = examQuestionsRef.current;
    const currentAnswers = userAnswersRef.current;
    const totalDuration = currentQuestions.length * 60;
    const remaining = auto ? 0 : Math.max(0, timeLeftRef.current);

    setElapsedSeconds(Math.max(0, totalDuration - remaining));
    if (auto) {
      setTimeLeft(0);
    }
    setWasAutoSubmitted(auto);
    setResultFilter('all');
    setShowGridDrawer(false);
    setShowQuitSheet(false);
    setShowSubmitSheet(false);
    setExamActive(false);
    setShowResult(true);

    const practicedIds = [];
    const wrongIds = [];
    for (let i = 0; i < currentQuestions.length; i += 1) {
      const q = currentQuestions[i];
      practicedIds.push(q.id);
      if (currentAnswers[q.id] !== q.answer) {
        wrongIds.push(q.id);
      }
    }

    const {
      onBatchSaveExamResult: batchSave,
      onSaveProgress: saveProgress,
      onSaveWrong: saveWrong
    } = callbacksRef.current;

    if (typeof batchSave === 'function') {
      batchSave(practicedIds, wrongIds);
    } else {
      practicedIds.forEach((id) => saveProgress && saveProgress(id));
      wrongIds.forEach((id) => saveWrong && saveWrong(id, true));
    }
  }, []);

  // Single interval per active exam session (never depend on timeLeft)
  useEffect(() => {
    if (!examActive) return undefined;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          // Run submission outside the state updater cleanly
          queueMicrotask(() => submitExam(true));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [examActive, submitExam]);

  const handleStartExam = useCallback(() => {
    const selected = sampleRandomQuestions(questions, examSize);
    setExamQuestions(selected);
    setUserAnswers({});
    setActiveIdx(0);
    setTimeLeft(selected.length * 60);
    setElapsedSeconds(0);
    setWasAutoSubmitted(false);
    setResultFilter('all');
    setShowGridDrawer(false);
    setShowQuitSheet(false);
    setShowSubmitSheet(false);
    setShowResult(false);
    setExamActive(true);
  }, [questions, examSize]);

  const handleOptionSelect = useCallback((q, optionKey) => {
    const isMulti = q.type === 'multi' || (q.answer && q.answer.length > 1);
    setUserAnswers((prev) => {
      if (!isMulti) {
        return { ...prev, [q.id]: optionKey };
      }
      const current = prev[q.id] ? prev[q.id].split('') : [];
      const nextArr = current.includes(optionKey)
        ? current.filter((k) => k !== optionKey)
        : [...current, optionKey].sort();
      const next = { ...prev };
      if (nextArr.length === 0) {
        delete next[q.id];
      } else {
        next[q.id] = nextArr.join('');
      }
      return next;
    });
  }, []);

  const handleConfirmQuit = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setShowQuitSheet(false);
    setShowGridDrawer(false);
    setExamActive(false);
    setShowResult(false);
  }, []);

  // Ref-based horizontal swipe navigation (zero re-renders on touchmove)
  const handleTouchStart = useCallback((e) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }, []);

  const handleTouchEnd = useCallback((e) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        setActiveIdx((prev) => Math.min(examQuestionsRef.current.length - 1, prev + 1));
      } else {
        setActiveIdx((prev) => Math.max(0, prev - 1));
      }
    }
  }, []);

  const answeredCount = useMemo(() => Object.keys(userAnswers).length, [userAnswers]);

  const { scoreCount, wrongCount, displayedQuestions } = useMemo(() => {
    let correct = 0;
    const items = [];
    for (let i = 0; i < examQuestions.length; i += 1) {
      const q = examQuestions[i];
      const uAns = userAnswers[q.id];
      const isCorrect = uAns === q.answer;
      if (isCorrect) correct += 1;
      if (resultFilter === 'all' || !isCorrect) {
        items.push({ q, idx: i, uAns, isCorrect });
      }
    }
    return {
      scoreCount: correct,
      wrongCount: examQuestions.length - correct,
      displayedQuestions: items
    };
  }, [examQuestions, userAnswers, resultFilter]);

  if (showResult) {
    const accuracy = examQuestions.length > 0
      ? Math.round((scoreCount / examQuestions.length) * 100)
      : 0;
    const unansweredCount = Math.max(0, examQuestions.length - answeredCount);

    return (
      <div className="tab-view fade-in">
        <header className="ios-header">
          <div className="ios-header-row">
            <h1 className="ios-header-title">考试结果</h1>
            <button
              type="button"
              className="ios-badge ios-badge-blue"
              onClick={() => setShowResult(false)}
              style={{ border: 'none', cursor: 'pointer', padding: '6px 12px', fontSize: '13px' }}
            >
              返回
            </button>
          </div>
        </header>

        <div className="ios-content" style={{ paddingBottom: '32px' }}>
          {wasAutoSubmitted && (
            <div
              className="ios-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 14px',
                marginBottom: '12px',
                backgroundColor: 'rgba(255, 149, 0, 0.12)',
                border: '0.5px solid rgba(255, 149, 0, 0.28)',
                color: 'var(--ios-orange)',
                fontSize: '13px',
                fontWeight: 500
              }}
            >
              <InfoIcon size={16} strokeWidth={2} />
              <span>时间到，已自动交卷</span>
            </div>
          )}

          {/* Score Card */}
          <div
            className="ios-card"
            style={{
              textAlign: 'center',
              padding: '24px 16px',
              background: 'linear-gradient(135deg, var(--bg-grouped), var(--highlight-bg))'
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                display: 'block',
                marginBottom: '6px'
              }}
            >
              模拟考得分
            </span>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'baseline',
                gap: '4px',
                marginBottom: '10px'
              }}
            >
              <span
                className="tabular-nums"
                style={{
                  fontSize: '48px',
                  fontWeight: 800,
                  color: 'var(--ios-blue)',
                  lineHeight: 1.05
                }}
              >
                {scoreCount}
              </span>
              <span className="tabular-nums" style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>
                / {examQuestions.length} 分
              </span>
            </div>

            <p className="tabular-nums" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              答对 {scoreCount} 题 · 答错 {wrongCount} 题 · 正确率 {accuracy}%
            </p>
          </div>

          {/* Quick Info */}
          <div
            className="ios-card"
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              padding: '12px 16px',
              fontSize: '13px'
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--text-tertiary)', marginBottom: '2px', fontSize: '12px' }}>
                总用时
              </span>
              <span className="tabular-nums" style={{ fontWeight: 600 }}>
                {formatTime(elapsedSeconds)}
              </span>
            </div>
            <div style={{ width: '0.5px', backgroundColor: 'var(--border-color)' }} />
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--text-tertiary)', marginBottom: '2px', fontSize: '12px' }}>
                未作答
              </span>
              <span className="tabular-nums" style={{ fontWeight: 600 }}>
                {unansweredCount} 题
              </span>
            </div>
          </div>

          {/* Filter Segment */}
          <div className="ios-segment" style={{ marginBottom: '14px' }}>
            <button
              type="button"
              className={`ios-segment-btn tabular-nums ${resultFilter === 'all' ? 'active' : ''}`}
              onClick={() => setResultFilter('all')}
            >
              全部题目 ({examQuestions.length})
            </button>
            <button
              type="button"
              className={`ios-segment-btn tabular-nums ${resultFilter === 'wrong' ? 'active' : ''}`}
              onClick={() => setResultFilter('wrong')}
            >
              仅看错题 ({wrongCount})
            </button>
          </div>

          {/* Question Review List */}
          {displayedQuestions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {displayedQuestions.map(({ q, idx, uAns, isCorrect }) => (
                <div
                  key={q.id}
                  className="ios-card review-card"
                  style={{
                    borderLeft: `4px solid ${isCorrect ? 'var(--ios-green)' : 'var(--ios-red)'}`,
                    margin: 0
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '8px',
                      fontSize: '11px'
                    }}
                  >
                    <span
                      style={{
                        color: 'var(--text-tertiary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      第 {idx + 1} 题 · {q.difficulty || '单选题'} · {q.chapter}
                    </span>
                    <span
                      className={`ios-badge ${isCorrect ? 'ios-badge-green' : 'ios-badge-red'}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                    >
                      {isCorrect ? <CheckCircleIcon size={12} /> : <XCircleIcon size={12} />}
                      {isCorrect ? '正确' : '错误'}
                    </span>
                  </div>

                  <div style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.5, marginBottom: '12px' }}>
                    {q.stem}
                  </div>

                  {q.image && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        marginBottom: '12px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '0.5px solid var(--border-color)',
                        padding: '6px'
                      }}
                    >
                      <img
                        src={q.image}
                        alt="题目配图"
                        style={{ maxWidth: '100%', maxHeight: '180px', objectFit: 'contain', borderRadius: '6px' }}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {Object.entries(q.options || {}).map(([key, val]) => {
                      if (!val) return null;
                      const isCorrectKey = q.answer.includes(key);
                      const isUserPicked = (uAns || '').includes(key);

                      const itemStyle = {
                        display: 'flex',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        backgroundColor: 'var(--bg-secondary)',
                        alignItems: 'flex-start',
                        gap: '8px',
                        border: '0.5px solid transparent'
                      };

                      if (isCorrectKey) {
                        itemStyle.backgroundColor = 'rgba(52, 199, 89, 0.14)';
                        itemStyle.border = '0.5px solid var(--ios-green)';
                      } else if (isUserPicked) {
                        itemStyle.backgroundColor = 'rgba(255, 59, 48, 0.14)';
                        itemStyle.border = '0.5px solid var(--ios-red)';
                      }

                      return (
                        <div key={key} style={itemStyle}>
                          <span style={{ fontWeight: 700, flexShrink: 0 }}>{key}.</span>
                          <span style={{ flex: 1, lineHeight: 1.45 }}>{val}</span>
                        </div>
                      );
                    })}
                  </div>

                  {(q.type === 'multi' || q.answer.length > 1 || !uAns) && (
                    <div
                      style={{
                        marginTop: '10px',
                        fontSize: '12px',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      你的答案：{uAns || '未作答'} · 正确答案：{q.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="ios-empty-state" style={{ padding: '40px 16px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(52, 199, 89, 0.12)',
                  color: 'var(--ios-green)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px'
                }}
              >
                <CheckCircleIcon size={28} strokeWidth={1.8} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                全部答对
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>本次模拟考试没有错题。</p>
            </div>
          )}

          <button
            type="button"
            className="ios-btn ios-btn-primary"
            style={{
              marginTop: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%'
            }}
            onClick={handleStartExam}
          >
            <RefreshIcon size={17} strokeWidth={2} />
            <span>重新开始模拟</span>
          </button>
        </div>
      </div>
    );
  }

  if (examActive && examQuestions.length > 0) {
    const activeQ = examQuestions[activeIdx];
    const activeAns = userAnswers[activeQ.id];
    const isMulti = activeQ.type === 'multi' || (activeQ.answer && activeQ.answer.length > 1);
    const unansweredCount = Math.max(0, examQuestions.length - answeredCount);
    const isUrgent = timeLeft <= 60;

    return (
      <div className="tab-view fade-in">
        {/* Exam Header */}
        <header className="ios-header">
          <div className="ios-header-row">
            <button
              type="button"
              onClick={() => setShowQuitSheet(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--ios-red)',
                fontSize: '16px',
                fontWeight: 500,
                cursor: 'pointer',
                padding: '4px 0'
              }}
            >
              退出
            </button>

            <div style={{ textAlign: 'center' }}>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: isUrgent ? 'var(--ios-red)' : 'var(--text-primary)',
                  lineHeight: 1.15
                }}
              >
                {formatTime(timeLeft)}
              </div>
              <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>剩余时间</span>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowGridDrawer(true)}
                aria-label="打开答题卡"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--ios-blue)',
                  fontSize: '15px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 0'
                }}
              >
                <GridIcon size={16} strokeWidth={1.9} />
                <span>答题卡</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSubmitSheet(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--ios-blue)',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '4px 0'
                }}
              >
                交卷
              </button>
            </div>
          </div>
        </header>

        {/* Progress Bar */}
        <div style={{ padding: '0 16px', marginTop: '10px' }}>
          <div
            className="tabular-nums"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              fontWeight: 600,
              marginBottom: '4px'
            }}
          >
            <span>题目 {activeIdx + 1} / {examQuestions.length}</span>
            <span>已答 {answeredCount} 题</span>
          </div>
          <div className="quiz-progress-bar" style={{ height: '4px', margin: 0 }}>
            <div
              className="quiz-progress-fill"
              style={{ width: `${((activeIdx + 1) / examQuestions.length) * 100}%` }}
            />
          </div>
        </div>

        <div
          ref={contentRef}
          className="ios-content"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '92px' }}
        >
          {/* Active Question Card */}
          <div className="ios-card" style={{ margin: 0, padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px',
                gap: '8px'
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                  maxWidth: '72%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {activeQ.chapter}
              </span>
              <span
                className={`ios-badge ${
                  activeQ.type === 'multi'
                    ? 'ios-badge-orange'
                    : activeQ.type === 'judge'
                      ? 'ios-badge-green'
                      : 'ios-badge-blue'
                }`}
              >
                {activeQ.difficulty}
              </span>
            </div>

            <div
              style={{
                fontSize: '17px',
                fontWeight: 600,
                lineHeight: 1.55,
                marginBottom: isMulti ? '8px' : '20px',
                whiteSpace: 'pre-wrap'
              }}
            >
              {activeQ.stem}
            </div>

            {isMulti && (
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--ios-orange)',
                  fontWeight: 500,
                  marginBottom: '16px'
                }}
              >
                多选题 · 可点击勾选多个选项
              </div>
            )}

            {activeQ.image && (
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
                  src={activeQ.image}
                  alt="题目配图"
                  style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', borderRadius: '8px' }}
                />
              </div>
            )}

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(activeQ.options || {}).map(([key, val]) => {
                if (!val) return null;
                const isSelected = isMulti ? (activeAns || '').includes(key) : activeAns === key;
                return (
                  <button
                    type="button"
                    key={key}
                    className={`quiz-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleOptionSelect(activeQ, key)}
                    style={{ width: '100%', textAlign: 'left', font: 'inherit' }}
                  >
                    <div className={`quiz-option-letter ${isMulti ? 'multi-box' : ''}`}>{key}</div>
                    <div style={{ flex: 1 }}>{val}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Floating bottom nav */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '12px 16px calc(12px + var(--safe-bottom)) 16px',
            background: 'linear-gradient(to top, var(--bg-system) 70%, transparent)',
            display: 'flex',
            gap: '12px',
            zIndex: 10
          }}
        >
          <button
            type="button"
            className="ios-btn ios-btn-secondary"
            style={{ flex: 1, padding: '12px' }}
            onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
            disabled={activeIdx === 0}
          >
            上一题
          </button>

          {activeIdx === examQuestions.length - 1 ? (
            <button
              type="button"
              className="ios-btn ios-btn-primary"
              style={{ flex: 1, padding: '12px' }}
              onClick={() => setShowSubmitSheet(true)}
            >
              提交答卷
            </button>
          ) : (
            <button
              type="button"
              className="ios-btn ios-btn-primary"
              style={{ flex: 1, padding: '12px' }}
              onClick={() => setActiveIdx((prev) => Math.min(examQuestions.length - 1, prev + 1))}
            >
              下一题
            </button>
          )}
        </div>

        {/* iOS Grid Drawer Overlay */}
        {showGridDrawer && (
          <div
            className="ios-sheet-backdrop"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.4)',
              zIndex: 1000,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end'
            }}
            onClick={() => setShowGridDrawer(false)}
          >
            <div
              className="ios-sheet-panel"
              style={{
                backgroundColor: 'var(--bg-grouped)',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
                padding: '16px 16px calc(20px + var(--safe-bottom)) 16px',
                maxHeight: '72%',
                overflowY: 'auto'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px',
                  borderBottom: '0.5px solid var(--border-color)',
                  paddingBottom: '10px'
                }}
              >
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600 }}>答题卡</h3>
                  <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    已答 {answeredCount} / {examQuestions.length} 题
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGridDrawer(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--ios-blue)',
                    fontSize: '15px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  完成
                </button>
              </div>

              <div className="exam-grid">
                {examQuestions.map((q, idx) => {
                  const answered = userAnswers[q.id] !== undefined;
                  const isActive = activeIdx === idx;
                  let cls = 'exam-grid-item tabular-nums';
                  if (isActive) cls += ' active';
                  else if (answered) cls += ' answered';

                  return (
                    <button
                      type="button"
                      key={q.id}
                      className={cls}
                      onClick={() => {
                        setActiveIdx(idx);
                        setShowGridDrawer(false);
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Quit Confirmation Sheet */}
        <ActionSheet
          open={showQuitSheet}
          onClose={() => setShowQuitSheet(false)}
          title="退出模拟考试？"
          subtitle="当前作答进度不会保存，退出后本次考试将作废。"
          actions={[
            {
              label: '退出考试',
              variant: 'danger',
              onClick: handleConfirmQuit
            },
            {
              label: '继续作答',
              variant: 'cancel',
              onClick: () => setShowQuitSheet(false)
            }
          ]}
        />

        {/* Submit Confirmation Sheet */}
        <ActionSheet
          open={showSubmitSheet}
          onClose={() => setShowSubmitSheet(false)}
          title="确认交卷？"
          subtitle={`已答 ${answeredCount} / ${examQuestions.length} 题，未答 ${unansweredCount} 题`}
          actions={[
            {
              label: '确认交卷',
              sublabel: '立即计算得分并归档错题',
              variant: 'primary',
              onClick: () => submitExam(false)
            },
            {
              label: '返回检查',
              variant: 'cancel',
              onClick: () => setShowSubmitSheet(false)
            }
          ]}
        />
      </div>
    );
  }

  // Configuration Panel
  return (
    <div className="tab-view fade-in">
      <header className="ios-header">
        <span className="ios-header-subtitle">Simulation</span>
        <h1 className="ios-header-title">模拟考试</h1>
      </header>

      <div className="ios-content">
        <div className="ios-card" style={{ padding: '24px 20px', textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'var(--highlight-bg, rgba(0, 122, 255, 0.12))',
              color: 'var(--ios-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px'
            }}
          >
            <TimerIcon size={28} strokeWidth={1.8} />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>习概模拟考场</h2>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              marginBottom: '20px'
            }}
          >
            从总库中随机抽取指定数量题目进行模拟测试，每题限时 1 分钟。交卷后自动核算成绩并将错题归入错题本。
          </p>

          {/* Selector */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              marginBottom: '20px'
            }}
          >
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>抽取题量</span>
            <div className="ios-segment" style={{ margin: 0, width: 'auto', minWidth: '210px' }}>
              {EXAM_SIZES.map((sz) => (
                <button
                  type="button"
                  key={sz}
                  className={`ios-segment-btn tabular-nums ${examSize === sz ? 'active' : ''}`}
                  onClick={() => setExamSize(sz)}
                >
                  {sz} 题
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="ios-btn ios-btn-primary" onClick={handleStartExam}>
            开始模拟考试
          </button>
        </div>

        <div className="ios-card" style={{ margin: 0, padding: '16px 18px' }}>
          <h3
            style={{
              fontSize: '15px',
              fontWeight: 600,
              marginBottom: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-primary)'
            }}
          >
            <span style={{ color: 'var(--ios-blue)', display: 'inline-flex', alignItems: 'center' }}>
              <InfoIcon size={16} strokeWidth={1.9} />
            </span>
            <span>考前须知</span>
          </h3>
          <ul
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              paddingLeft: '18px',
              lineHeight: 1.65,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <li>考卷满分为所选题量总数（如 20 题即 20 分）。</li>
            <li>作答时可左右滑动切题，或点击右上角“答题卡”跳转题号。</li>
            <li>中途退出则本次考试作废且不记录成绩。</li>
            <li>交卷后系统将自动保存错题至本地错题本。</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
