import React, { useState } from 'react';

export default function HomeView({ 
  questions, 
  progress, 
  wrongQuestions, 
  bookmarkedQuestions, 
  onSelectChapter 
}) {
  const [selectedChapterForMenu, setSelectedChapterForMenu] = useState(null);

  // Group questions by chapter
  const chaptersMap = {};
  questions.forEach(q => {
    if (!chaptersMap[q.chapter]) {
      chaptersMap[q.chapter] = [];
    }
    chaptersMap[q.chapter].push(q);
  });

  const chapters = Object.keys(chaptersMap).map(chName => {
    const qList = chaptersMap[chName];
    const doneCount = qList.filter(q => progress[q.id]).length;
    return {
      name: chName,
      total: qList.length,
      done: doneCount,
      cleanName: chName
    };
  });

  // Calculate overall stats
  const totalQuestions = questions.length;
  const doneQuestions = Object.keys(progress).length;
  const wrongCount = Object.keys(wrongQuestions).length;
  const bookmarkCount = Object.keys(bookmarkedQuestions).length;

  const typeGroups = [
    { key: '__type__:single', label: '单选题', badgeClass: 'ios-badge-blue', list: questions.filter(q => q.type === 'single') },
    { key: '__type__:multi', label: '多选题', badgeClass: 'ios-badge-orange', list: questions.filter(q => q.type === 'multi') },
    { key: '__type__:judge', label: '判断题', badgeClass: 'ios-badge-green', list: questions.filter(q => q.type === 'judge') },
  ];

  const handleChapterClick = (chapterName) => {
    setSelectedChapterForMenu(chapterName);
  };

  const handleStartMode = (mode, startIndex = 0) => {
    if (selectedChapterForMenu) {
      onSelectChapter(selectedChapterForMenu, mode, startIndex);
      setSelectedChapterForMenu(null);
    }
  };
  const chQuestions = selectedChapterForMenu
    ? selectedChapterForMenu.startsWith('__type__:')
      ? questions.filter(q => q.type === selectedChapterForMenu.replace('__type__:', ''))
      : questions.filter(q => q.chapter === selectedChapterForMenu)
    : [];
  const doneInCh = selectedChapterForMenu ? chQuestions.filter(q => progress[q.id]).length : 0;
  const firstUnansweredIndex = selectedChapterForMenu ? chQuestions.findIndex(q => !progress[q.id]) : 0;
  const selectedMenuTitle = selectedChapterForMenu === '__type__:single'
    ? '题型专项 · 单选题'
    : selectedChapterForMenu === '__type__:multi'
    ? '题型专项 · 多选题'
    : selectedChapterForMenu === '__type__:judge'
    ? '题型专项 · 判断题'
    : selectedChapterForMenu;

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
        {/* Stats Section */}
        <div 
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 1fr)', 
            gap: '12px', 
            marginBottom: '16px' 
          }}
        >
          <div className="ios-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>已刷进度</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-heading)' }}>{doneQuestions}</span>
              <span style={{ fontSize: '13px', color: 'var(--ios-gray)' }}>/ {totalQuestions} 题</span>
            </div>
            <div className="quiz-progress-bar" style={{ margin: '6px 0 0 0', height: '4px' }}>
              <div 
                className="quiz-progress-fill" 
                style={{ width: `${totalQuestions > 0 ? (doneQuestions / totalQuestions) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="ios-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>待挑战错题</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span style={{ fontSize: '24px', fontWeight: '700', color: wrongCount > 0 ? 'var(--ios-red)' : 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>{wrongCount}</span>
              <span style={{ fontSize: '13px', color: 'var(--ios-gray)' }}>道题</span>
            </div>
          </div>
        </div>

        {/* Second Row Stats */}
        <div className="ios-card" style={{ display: 'flex', justifyContent: 'space-around', padding: '12px 16px', marginBottom: '20px' }}>
          <div style={{ textAlign: 'center' }}>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: '2px' }}>收藏题目</span>
            <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--ios-orange)' }}>⭐ {bookmarkCount}</span>
          </div>
          <div style={{ width: '0.5px', backgroundColor: 'var(--border-color)' }} />
          <div style={{ textAlign: 'center' }}>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: '2px' }}>题库总计</span>
            <span style={{ fontSize: '16px', fontWeight: '700' }}>📚 {chapters.length} 套作业</span>
          </div>
        </div>

        {/* Quick Start Button */}
        <button 
          className="ios-btn ios-btn-primary" 
          style={{ marginBottom: '14px' }}
          onClick={() => onSelectChapter('__all__', 'practice')}
        >
          ⚡ 随机快速刷 20 题
        </button>

        {/* Type-based Quick Practice */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '22px' }}>
          {typeGroups.map(tg => {
            const doneT = tg.list.filter(q => progress[q.id]).length;
            return (
              <div
                key={tg.key}
                className="ios-card"
                onClick={() => handleChapterClick(tg.key)}
                style={{
                  margin: 0,
                  padding: '12px 8px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span className={`ios-badge ${tg.badgeClass}`} style={{ fontSize: '12px' }}>{tg.label}</span>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  {doneT}/{tg.list.length} 题
                </span>
              </div>
            );
          })}
        </div>

        {/* Chapters Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', paddingLeft: '4px' }}>
          <h2 style={{ fontSize: '17px', fontWeight: '600' }}>章节目录</h2>
          <span style={{ fontSize: '12px', color: 'var(--ios-gray)' }}>点击选择练习模式</span>
        </div>

        {/* Chapters List */}
        <div className="ios-list">
          {chapters.map((ch, idx) => (
            <div 
              key={ch.name} 
              className="ios-list-item"
              onClick={() => handleChapterClick(ch.name)}
            >
              <div className="ios-list-item-title">
                <span style={{ color: 'var(--ios-blue)', marginRight: '6px', fontWeight: '600' }}>{ch.cleanName.split(' · ')[0]}</span>
                {ch.cleanName.includes(' · ') ? `· ${ch.cleanName.split(' · ').slice(1).join(' · ')}` : ''}
              </div>
              <div className="ios-list-item-meta">
                <span style={{ fontSize: '12px', color: ch.done === ch.total ? 'var(--ios-green)' : 'var(--text-secondary)', fontWeight: '600' }}>
                  {ch.done}/{ch.total}
                </span>
                <span className="ios-chevron" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* iOS Style Action Sheet Menu Overlay */}
      {selectedChapterForMenu && (
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            animation: 'fadeIn 0.25s ease-out'
          }}
          onClick={() => setSelectedChapterForMenu(null)}
        >
          <div 
            style={{
              backgroundColor: 'var(--bg-grouped)',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              padding: '16px 16px calc(16px + var(--safe-bottom)) 16px',
              boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', padding: '8px 0', borderBottom: '0.5px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>选择刷题模式</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {selectedMenuTitle}
              </p>
            </div>

            {doneInCh > 0 && doneInCh < chQuestions.length ? (
              <>
                <button 
                  className="ios-btn ios-btn-primary" 
                  style={{ fontSize: '16px' }}
                  onClick={() => handleStartMode('practice', firstUnansweredIndex)}
                >
                  ▶️ 接着上次刷 (第 {firstUnansweredIndex + 1} 题)
                </button>

                <button 
                  className="ios-btn ios-btn-secondary" 
                  style={{ backgroundColor: 'var(--highlight-bg)', color: 'var(--ios-blue)', fontSize: '16px' }}
                  onClick={() => handleStartMode('practice', 0)}
                >
                  ✍️ 顺序练习模式 (重新开始)
                </button>
              </>
            ) : (
              <button 
                className="ios-btn ios-btn-primary" 
                style={{ fontSize: '16px' }}
                onClick={() => handleStartMode('practice', 0)}
              >
                ✍️ 顺序练习模式 (从头开始)
              </button>
            )}

            <button 
              className="ios-btn ios-btn-secondary" 
              style={{ backgroundColor: 'rgba(52, 199, 89, 0.1)', color: 'var(--ios-green)', fontSize: '16px' }}
              onClick={() => handleStartMode('memorize', 0)}
            >
              📖 背题模式 (直接查看答案)
            </button>

            <button 
              className="ios-btn" 
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', marginTop: '6px' }}
              onClick={() => setSelectedChapterForMenu(null)}
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
