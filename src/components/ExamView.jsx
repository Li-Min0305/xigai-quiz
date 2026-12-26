import React, { useState, useEffect, useRef } from 'react';

export default function ExamView({ questions, onSaveWrong, onSaveProgress, onExamActiveChange }) {
  const [examActive, setExamActive] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [examSize, setExamSize] = useState(20);
  const [examQuestions, setExamQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({}); // { qId: optionKey }
  const [activeIdx, setActiveIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showGridDrawer, setShowGridDrawer] = useState(false);
  const timerRef = useRef(null);

  // Notify parent of active state changes
  useEffect(() => {
    if (onExamActiveChange) {
      onExamActiveChange(examActive);
    }
  }, [examActive, onExamActiveChange]);

  // Countdown timer effect
  useEffect(() => {
    if (examActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleSubmitExam(true); // Auto-submit when time is up
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examActive, timeLeft]);

  const handleStartExam = () => {
    // Randomly select N questions from database
    const shuffled = [...questions].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(examSize, questions.length));
    
    setExamQuestions(selected);
    setUserAnswers({});
    setActiveIdx(0);
    setTimeLeft(examSize * 60); // 1 minute per question
    setExamActive(true);
    setShowResult(false);
    setShowGridDrawer(false);
  };

  const handleOptionSelect = (q, optionKey) => {
    const isMulti = q.type === 'multi' || (q.answer && q.answer.length > 1);
    setUserAnswers(prev => {
      if (!isMulti) {
        return { ...prev, [q.id]: optionKey };
      }
      const current = prev[q.id] ? prev[q.id].split('') : [];
      const nextArr = current.includes(optionKey)
        ? current.filter(k => k !== optionKey)
        : [...current, optionKey].sort();
      const next = { ...prev };
      if (nextArr.length === 0) {
        delete next[q.id];
      } else {
        next[q.id] = nextArr.join('');
      }
      return next;
    });
  };

  const handleSubmitExam = (auto = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setExamActive(false);
    setShowResult(true);
    setShowGridDrawer(false);

    // Save incorrect answers to the wrong question book, and save done progress
    examQuestions.forEach(q => {
      onSaveProgress(q.id); // Mark as practiced
      const userAns = userAnswers[q.id];
      if (userAns !== q.answer) {
        onSaveWrong(q.id, true); // Add to wrong book
      }
    });

    if (!auto) {
      alert('交卷成功！点击查看答卷分析');
    } else {
      alert('时间到，系统已自动交卷！');
    }
  };

  const handleQuitExam = () => {
    if (window.confirm('确定退出考试吗？当前进度不会保存。')) {
      if (timerRef.current) clearInterval(timerRef.current);
      setExamActive(false);
      setShowResult(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const scoreCount = examQuestions.filter(q => userAnswers[q.id] === q.answer).length;

  if (showResult) {
    return (
      <div className="tab-view fade-in">
        <header className="ios-header">
          <div className="ios-header-row">
            <h1 className="ios-header-title">考试结果</h1>
            <button 
              className="ios-badge ios-badge-blue" 
              onClick={() => setShowResult(false)}
              style={{ border: 'none', cursor: 'pointer' }}
            >
              返回
            </button>
          </div>
        </header>

        <div className="ios-content" style={{ paddingBottom: '30px' }}>
          {/* Score Card */}
          <div className="ios-card" style={{ textAlign: 'center', padding: '24px 16px', background: 'linear-gradient(135deg, var(--bg-grouped), var(--highlight-bg))' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500, display: 'block', marginBottom: '8px' }}>模拟考得分</span>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: '4px', marginBottom: '12px' }}>
              <span style={{ fontSize: '48px', fontWeight: '800', color: 'var(--ios-blue)', fontFamily: 'var(--font-heading)' }}>{scoreCount}</span>
              <span style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>/ {examQuestions.length} 分</span>
            </div>
            
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              答对 {scoreCount} 题，答错 {examQuestions.length - scoreCount} 题
            </p>
          </div>

          {/* Quick Info */}
          <div className="ios-card" style={{ display: 'flex', justifyContent: 'space-around', padding: '12px 16px', fontSize: '13px' }}>
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--ios-gray)', marginBottom: '2px' }}>总用时</span>
              <span style={{ fontWeight: '600' }}>{formatTime(examQuestions.length * 60 - timeLeft)}</span>
            </div>
            <div style={{ width: '0.5px', backgroundColor: 'var(--border-color)' }} />
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--ios-gray)', marginBottom: '2px' }}>未作答</span>
              <span style={{ fontWeight: '600' }}>{examQuestions.length - Object.keys(userAnswers).length} 题</span>
            </div>
          </div>

          <h2 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px', paddingLeft: '4px' }}>答卷核对</h2>
          
          {/* Question Review List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {examQuestions.map((q, idx) => {
              const uAns = userAnswers[q.id];
              const isCorrect = uAns === q.answer;
              
              return (
                <div key={q.id} className="ios-card" style={{ borderLeft: `4px solid ${isCorrect ? 'var(--ios-green)' : 'var(--ios-red)'}`, margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '11px' }}>
                    <span style={{ color: 'var(--ios-gray)' }}>第 {idx + 1} 题 · {q.difficulty || '单选题'} · {q.chapter}</span>
                    <span className={`ios-badge ${isCorrect ? 'ios-badge-green' : 'ios-badge-red'}`}>
                      {isCorrect ? '正确' : '错误'}
                    </span>
                  </div>

                  <div style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>{q.stem}</div>

                  {/* Question Image */}
                  {q.image && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#f2f2f7', border: '1px solid var(--border-color)', padding: '6px' }}>
                      <img 
                        src={q.image} 
                        alt="题目配图" 
                        style={{ maxWidth: '100%', maxHeight: '180px', objectFit: 'contain', borderRadius: '6px' }} 
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {Object.entries(q.options).map(([key, val]) => {
                      if (!val) return null;
                      let itemStyle = {
                        display: 'flex',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        backgroundColor: 'var(--bg-secondary)',
                        alignItems: 'center',
                        gap: '8px'
                      };
                      
                      const isCorrectKey = q.answer.includes(key);
                      const isUserPicked = (uAns || '').includes(key);

                      if (isCorrectKey) {
                        itemStyle.backgroundColor = 'rgba(52, 199, 89, 0.15)';
                        itemStyle.border = '0.5px solid var(--ios-green)';
                      } else if (isUserPicked) {
                        itemStyle.backgroundColor = 'rgba(255, 59, 48, 0.15)';
                        itemStyle.border = '0.5px solid var(--ios-red)';
                      }

                      return (
                        <div key={key} style={itemStyle}>
                          <span style={{ fontWeight: '700' }}>{key}.</span>
                          <span>{val}</span>
                        </div>
                      );
                    })}
                  </div>
                  {(q.type === 'multi' || q.answer.length > 1) && (
                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      你的答案：{uAns || '未作答'} · 正确答案：{q.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button 
            className="ios-btn ios-btn-primary" 
            style={{ marginTop: '20px' }}
            onClick={handleStartExam}
          >
            🔄 重新作答此卷
          </button>
        </div>
      </div>
    );
  }

  if (examActive) {
    const activeQ = examQuestions[activeIdx];
    const activeAns = userAnswers[activeQ.id];
    
    return (
      <div className="tab-view fade-in">
        {/* Exam Header */}
        <header className="ios-header">
          <div className="ios-header-row">
            <button 
              onClick={handleQuitExam} 
              style={{ background: 'transparent', border: 'none', color: 'var(--ios-red)', fontSize: '16px', fontWeight: '500', cursor: 'pointer' }}
            >
              退出
            </button>
            
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: '700', fontFamily: 'var(--font-heading)' }}>{formatTime(timeLeft)}</div>
              <span style={{ fontSize: '10px', color: 'var(--ios-gray)' }}>模拟考时间</span>
            </div>
            
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button 
                onClick={() => setShowGridDrawer(true)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--ios-blue)', fontSize: '15px', fontWeight: '500', cursor: 'pointer' }}
              >
                答题卡
              </button>
              <button 
                onClick={() => handleSubmitExam(false)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--ios-blue)', fontSize: '16px', fontWeight: '600', cursor: 'pointer' }}
              >
                交卷
              </button>
            </div>
          </div>
        </header>

        {/* Progress Bar */}
        <div style={{ padding: '0 16px', marginTop: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600', marginBottom: '4px' }}>
            <span>题目 {activeIdx + 1} / {examQuestions.length}</span>
            <span>已答 {Object.keys(userAnswers).length} 题</span>
          </div>
          <div className="quiz-progress-bar" style={{ height: '4px', margin: 0 }}>
            <div className="quiz-progress-fill" style={{ width: `${((activeIdx + 1) / examQuestions.length) * 100}%` }} />
          </div>
        </div>

        <div className="ios-content" style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '90px' }}>
          {/* Active Question Card */}
          <div className="ios-card" style={{ margin: 0, padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '72%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeQ.chapter}
              </span>
              <span className={`ios-badge ${activeQ.type === 'multi' ? 'ios-badge-orange' : activeQ.type === 'judge' ? 'ios-badge-green' : 'ios-badge-blue'}`}>
                {activeQ.difficulty}
              </span>
            </div>

            <div style={{ fontSize: '16px', fontWeight: '600', lineHeight: '1.5', marginBottom: activeQ.type === 'multi' ? '8px' : '20px', whiteSpace: 'pre-wrap' }}>
              {activeQ.stem}
            </div>

            {activeQ.type === 'multi' && (
              <div style={{ fontSize: '12px', color: 'var(--ios-orange)', fontWeight: '500', marginBottom: '16px' }}>
                多选题 · 可点击勾选多个选项
              </div>
            )}

            {/* Question Image */}
            {activeQ.image && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#f2f2f7', border: '1px solid var(--border-color)', padding: '8px' }}>
                <img 
                  src={activeQ.image} 
                  alt="题目配图" 
                  style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', borderRadius: '8px' }} 
                />
              </div>
            )}

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(activeQ.options).map(([key, val]) => {
                if (!val) return null;
                const isMulti = activeQ.type === 'multi' || (activeQ.answer && activeQ.answer.length > 1);
                const isSelected = isMulti ? (activeAns || '').includes(key) : activeAns === key;
                return (
                  <div 
                    key={key} 
                    className={`quiz-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleOptionSelect(activeQ, key)}
                  >
                    <div className={`quiz-option-letter ${isMulti ? 'multi-box' : ''}`}>{key}</div>
                    <div style={{ flex: 1 }}>{val}</div>
                  </div>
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
            className="ios-btn ios-btn-secondary" 
            style={{ flex: 1, padding: '12px' }}
            onClick={() => setActiveIdx(prev => Math.max(0, prev - 1))}
            disabled={activeIdx === 0}
          >
            上一题
          </button>
          
          <button 
            className="ios-btn ios-btn-primary" 
            style={{ flex: 1, padding: '12px' }}
            onClick={() => setActiveIdx(prev => Math.min(examQuestions.length - 1, prev + 1))}
            disabled={activeIdx === examQuestions.length - 1}
          >
            下一题
          </button>
        </div>

        {/* iOS Grid Drawer Overlay */}
        {showGridDrawer && (
          <div 
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.4)',
              zIndex: 1000,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              animation: 'fadeIn 0.25s'
            }}
            onClick={() => setShowGridDrawer(false)}
          >
            <div 
              style={{
                backgroundColor: 'var(--bg-grouped)',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
                padding: '16px 16px calc(20px + var(--safe-bottom)) 16px',
                maxHeight: '70%',
                overflowY: 'auto'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '0.5px solid var(--border-color)', paddingBottom: '10px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600' }}>答题卡</h3>
                <button 
                  onClick={() => setShowGridDrawer(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--ios-blue)', fontSize: '15px', fontWeight: '600' }}
                >
                  确定
                </button>
              </div>

              <div className="exam-grid">
                {examQuestions.map((q, idx) => {
                  const answered = userAnswers[q.id] !== undefined;
                  const isActive = activeIdx === idx;
                  let cls = "exam-grid-item";
                  if (isActive) cls += " active";
                  else if (answered) cls += " answered";
                  
                  return (
                    <div 
                      key={q.id} 
                      className={cls}
                      onClick={() => {
                        setActiveIdx(idx);
                        setShowGridDrawer(false);
                      }}
                    >
                      {idx + 1}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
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
        <div className="ios-card" style={{ padding: '20px', textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>⏱️</div>
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '6px' }}>习概模拟考场</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '16px' }}>
            从总库中随机抽取指定数量题目进行模拟测试，每题限时 1 分钟。答题过程中不显示判定，交卷后输出详细核对结果并将错题自动归入错题本。
          </p>

          {/* Selector */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '20px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>抽取题量:</span>
            <div style={{ display: 'flex', border: '1px solid var(--border-card)', borderRadius: '6px', overflow: 'hidden' }}>
              {[20, 50, 100].map(sz => (
                <button
                  key={sz}
                  onClick={() => setExamSize(sz)}
                  style={{
                    padding: '8px 12px',
                    border: 'none',
                    backgroundColor: examSize === sz ? 'var(--ios-blue)' : 'var(--bg-secondary)',
                    color: examSize === sz ? 'white' : 'var(--text-primary)',
                    fontWeight: '600',
                    fontSize: '13px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {sz}题
                </button>
              ))}
            </div>
          </div>

          <button className="ios-btn ios-btn-primary" onClick={handleStartExam}>
            🚀 开始限时测试
          </button>
        </div>

        <div className="ios-card" style={{ margin: 0 }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '8px' }}>📋 考前需知</h3>
          <ul style={{ fontSize: '13px', color: 'var(--text-secondary)', paddingLeft: '20px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>考卷满分为选择题量的总数（如 20 题即 20 分）。</li>
            <li>作答过程中可以随时点击右上角的“答题卡”跳转到特定题号。</li>
            <li>中途退出则本次考试作废且不记录成绩。</li>
            <li>系统将自动保存您的错题到本地错题本。</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
