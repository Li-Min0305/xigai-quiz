import React, { useState, useEffect } from 'react';

export default function QuizCard({
  questionSet,
  mode, // 'practice' or 'memorize'
  startIndex = 0,
  progress,
  onSaveProgress,
  wrongQuestions,
  onSaveWrong,
  bookmarkedQuestions,
  onSaveBookmark,
  onQuit
}) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [sessionAnswers, setSessionAnswers] = useState({}); // { [qId]: submittedAnswerString }
  const [pendingMulti, setPendingMulti] = useState({}); // { [qId]: string[] }
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  // Reset index and selected state when questionSet or startIndex changes
  useEffect(() => {
    setCurrentIndex(startIndex || 0);
    setSessionAnswers({});
    setPendingMulti({});
  }, [questionSet, startIndex]);

  if (!questionSet || questionSet.length === 0) {
    return (
      <div className="tab-view fade-in">
        <header className="ios-header">
          <div className="ios-header-row">
            <h1 className="ios-header-title">练习</h1>
            <button className="ios-badge ios-badge-blue" onClick={onQuit} style={{ border: 'none', cursor: 'pointer' }}>退出</button>
          </div>
        </header>
        <div className="ios-content" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50%' }}>
          <p style={{ color: 'var(--text-secondary)' }}>没有可练习的题目</p>
        </div>
      </div>
    );
  }

  const currentQuestion = questionSet[currentIndex];
  const isMulti = currentQuestion.type === 'multi' || (currentQuestion.answer && currentQuestion.answer.length > 1);
  const bookmarked = !!bookmarkedQuestions[currentQuestion.id];
  const chosen = sessionAnswers[currentQuestion.id] || null;
  const pendingSelected = pendingMulti[currentQuestion.id] || [];

  const submitAnswer = (answerStr) => {
    setSessionAnswers(prev => ({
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
      setPendingMulti(prev => {
        const cur = prev[currentQuestion.id] || [];
        const next = cur.includes(optionKey)
          ? cur.filter(k => k !== optionKey)
          : [...cur, optionKey].sort();
        return { ...prev, [currentQuestion.id]: next };
      });
      return;
    }

    submitAnswer(optionKey);
  };

  const handleSubmitMulti = () => {
    if (!isMulti || chosen !== null || pendingSelected.length === 0) return;
    const answerStr = [...pendingSelected].sort().join('');
    submitAnswer(answerStr);
  };

  const handleNext = () => {
    if (currentIndex < questionSet.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Swiping gestures
  const minSwipeDistance = 50;

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      handleNext();
    } else if (isRightSwipe) {
      handlePrev();
    }
  };

  const getTypeBadge = (q) => {
    const label = q.difficulty || (q.type === 'multi' ? '多选题' : q.type === 'judge' ? '判断题' : '单选题');
    if (label === '多选题' || q.type === 'multi') return <span className="ios-badge ios-badge-orange">多选题</span>;
    if (label === '判断题' || q.type === 'judge') return <span className="ios-badge ios-badge-green">判断题</span>;
    if (label === '简单') return <span className="ios-badge ios-badge-green">简单</span>;
    if (label === '困难') return <span className="ios-badge ios-badge-red">困难</span>;
    return <span className="ios-badge ios-badge-blue">{label}</span>;
  };

  const progressPercent = ((currentIndex + 1) / questionSet.length) * 100;
  const isChosenCorrect = chosen !== null && chosen === currentQuestion.answer;

  return (
    <div className="tab-view fade-in" style={{ height: '100%' }}>
      <header className="ios-header">
        <div className="ios-header-row">
          <button 
            onClick={onQuit} 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--ios-blue)', 
              fontSize: '16px', 
              fontWeight: '500', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span style={{ transform: 'rotate(180deg)', display: 'inline-block' }}><span className="ios-chevron" style={{ width: '10px', height: '10px', borderWidth: '2.5px 2.5px 0 0' }} /></span> 退出
          </button>
          
          <h2 style={{ fontSize: '16px', fontWeight: '600' }}>
            {mode === 'memorize' ? '📖 背题模式' : '✍️ 练习模式'}
          </h2>
          
          <button 
            onClick={() => onSaveBookmark(currentQuestion.id)} 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              fontSize: '22px', 
              cursor: 'pointer' 
            }}
          >
            {bookmarked ? '⭐' : '☆'}
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div style={{ padding: '0 16px', marginTop: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600', marginBottom: '4px' }}>
          <span>进度 {currentIndex + 1} / {questionSet.length}</span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="quiz-progress-bar" style={{ height: '4px', margin: 0 }}>
          <div className="quiz-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div 
        className="ios-content"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '90px' }}
      >
        {/* Main Card */}
        <div className="ios-card" style={{ margin: 0, padding: '20px' }}>
          {/* Tags */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500', maxWidth: '72%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentQuestion.chapter}
            </span>
            {getTypeBadge(currentQuestion)}
          </div>

          {/* Question Stem */}
          <div style={{ fontSize: '17px', fontWeight: '600', lineHeight: '1.5', color: 'var(--text-primary)', marginBottom: isMulti && mode === 'practice' && chosen === null ? '8px' : '20px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {currentQuestion.stem}
          </div>

          {isMulti && mode === 'practice' && chosen === null && (
            <div style={{ fontSize: '12px', color: 'var(--ios-orange)', fontWeight: '500', marginBottom: '16px' }}>
              提示：本题为多选题，请选择所有正确选项后点击下方“确认提交”
            </div>
          )}

          {/* Question Image */}
          {currentQuestion.image && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#f2f2f7', border: '1px solid var(--border-color)', padding: '8px' }}>
              <img 
                src={currentQuestion.image} 
                alt="题目配图" 
                style={{ maxWidth: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '8px' }} 
              />
            </div>
          )}

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {Object.entries(currentQuestion.options).map(([key, value]) => {
              if (!value) return null;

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
                  onClick={() => handleOptionClick(key)}
                >
                  <div className={`quiz-option-letter ${isMulti ? 'multi-box' : ''}`}>{key}</div>
                  <div style={{ flex: 1 }}>{value}</div>
                </div>
              );
            })}
          </div>

          {/* Compact Multi-choice Result Verdict */}
          {mode === 'practice' && isMulti && chosen !== null && (
            <div
              style={{
                marginTop: '14px',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: '600',
                backgroundColor: isChosenCorrect ? 'rgba(52, 199, 89, 0.12)' : 'rgba(255, 59, 48, 0.12)',
                color: isChosenCorrect ? 'var(--ios-green)' : 'var(--ios-red)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span>{isChosenCorrect ? '✅ 回答正确' : `❌ 回答错误（你的选择：${chosen}）`}</span>
              <span>正确答案：{currentQuestion.answer}</span>
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Navigation buttons */}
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
          className="ios-btn ios-btn-secondary" 
          style={{ flex: 1, padding: '12px' }}
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          上一题
        </button>

        {mode === 'practice' && chosen === null ? (
          isMulti && pendingSelected.length > 0 ? (
            <button 
              className="ios-btn ios-btn-primary" 
              style={{ flex: 2, padding: '12px' }}
              onClick={handleSubmitMulti}
            >
              ✅ 确认提交 ({pendingSelected.join('')})
            </button>
          ) : (
            <button 
              className="ios-btn ios-btn-primary" 
              style={{ flex: 2, padding: '12px' }}
              onClick={() => submitAnswer(currentQuestion.answer)}
            >
              👀 直接看答案
            </button>
          )
        ) : (
          <button 
            className="ios-btn ios-btn-primary" 
            style={{ flex: 2, padding: '12px' }}
            onClick={handleNext}
            disabled={currentIndex === questionSet.length - 1}
          >
            下一题
          </button>
        )}
      </div>
    </div>
  );
}
