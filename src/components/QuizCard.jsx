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
  const [sessionAnswers, setSessionAnswers] = useState({}); // { [qId]: chosenOptionKey }
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  // Reset index and selected state when questionSet or startIndex changes
  useEffect(() => {
    setCurrentIndex(startIndex || 0);
    setSessionAnswers({});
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
  const bookmarked = !!bookmarkedQuestions[currentQuestion.id];
  const chosen = sessionAnswers[currentQuestion.id] || null;

  const handleOptionClick = (optionKey) => {
    if (mode === 'memorize' || chosen !== null) return;

    // Record answer for this session to remember it
    setSessionAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: optionKey
    }));

    onSaveProgress(currentQuestion.id);

    if (optionKey !== currentQuestion.answer) {
      onSaveWrong(currentQuestion.id, true);
    }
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

  // Swiping guestures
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

  const getDifficultyBadge = (diff) => {
    if (diff === '简单') return <span className="ios-badge ios-badge-green">简单</span>;
    if (diff === '困难') return <span className="ios-badge ios-badge-red">困难</span>;
    if (diff === '单选题') return <span className="ios-badge ios-badge-blue">单选题</span>;
    return <span className="ios-badge ios-badge-orange">{diff}</span>;
  };

  const progressPercent = ((currentIndex + 1) / questionSet.length) * 100;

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
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentQuestion.chapter}
            </span>
            {getDifficultyBadge(currentQuestion.difficulty)}
          </div>

          {/* Question Stem */}
          <div style={{ fontSize: '17px', fontWeight: '600', lineHeight: '1.5', color: 'var(--text-primary)', marginBottom: '20px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {currentQuestion.stem}
          </div>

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
              if (!value) return null; // Skip if empty option

              let optionClass = 'quiz-option';
              if (mode === 'memorize') {
                if (key === currentQuestion.answer) {
                  optionClass += ' correct';
                }
              } else if (chosen !== null) {
                if (key === currentQuestion.answer) {
                  optionClass += ' correct';
                } else if (chosen === key) {
                  optionClass += ' incorrect';
                }
              }

              return (
                <div 
                  key={key} 
                  className={optionClass}
                  onClick={() => handleOptionClick(key)}
                >
                  <div className="quiz-option-letter">{key}</div>
                  <div style={{ flex: 1 }}>{value}</div>
                </div>
              );
            })}
          </div>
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
          <button 
            className="ios-btn ios-btn-primary" 
            style={{ flex: 2, padding: '12px' }}
            onClick={() => handleOptionClick(currentQuestion.answer)} // Auto-reveal answer as chosen
          >
            👀 直接看答案
          </button>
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
