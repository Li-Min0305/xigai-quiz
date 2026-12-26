import React, { useState, useEffect } from 'react';
import './App.css';
import questionsData from './data/questions.json';

// Component imports
import NavBar from './components/NavBar';
import HomeView from './components/HomeView';
import QuizCard from './components/QuizCard';
import ExamView from './components/ExamView';
import WrongBookView from './components/WrongBookView';
import SearchView from './components/SearchView';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  
  // LocalStorage state management
  const [progress, setProgress] = useState({});
  const [wrongQuestions, setWrongQuestions] = useState({});
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState({});
  
  // Active quiz session state
  const [quizActive, setQuizActive] = useState(false);
  const [quizSet, setQuizSet] = useState([]);
  const [quizMode, setQuizMode] = useState('practice');
  const [lastSession, setLastSession] = useState(null);
  const [examActive, setExamActive] = useState(false);
  const [quizStartIndex, setQuizStartIndex] = useState(0);

  // Load state from localStorage on init
  useEffect(() => {
    try {
      const savedProgress = localStorage.getItem('xigai_quiz_progress');
      const savedWrong = localStorage.getItem('xigai_quiz_wrong');
      const savedBookmarks = localStorage.getItem('xigai_quiz_bookmarks');
      const savedLastSession = localStorage.getItem('xigai_quiz_last_session');

      if (savedProgress) setProgress(JSON.parse(savedProgress));
      if (savedWrong) setWrongQuestions(JSON.parse(savedWrong));
      if (savedBookmarks) setBookmarkedQuestions(JSON.parse(savedBookmarks));
      if (savedLastSession) setLastSession(JSON.parse(savedLastSession));
    } catch (e) {
      console.error('Failed to load localStorage data', e);
    }
  }, []);

  // Helpers to save state to localStorage
  const saveToLocalStorage = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Failed to save ${key} to localStorage`, e);
    }
  };

  const handleSaveProgress = (qId) => {
    setProgress(prev => {
      const next = { ...prev, [qId]: true };
      saveToLocalStorage('xigai_quiz_progress', next);
      return next;
    });
  };

  const handleSaveWrong = (qId, isWrong) => {
    setWrongQuestions(prev => {
      const next = { ...prev };
      if (isWrong) {
        next[qId] = true;
      } else {
        delete next[qId];
      }
      saveToLocalStorage('xigai_quiz_wrong', next);
      return next;
    });
  };

  const handleSaveBookmark = (qId) => {
    setBookmarkedQuestions(prev => {
      const next = { ...prev };
      if (next[qId]) {
        delete next[qId];
      } else {
        next[qId] = true;
      }
      saveToLocalStorage('xigai_quiz_bookmarks', next);
      return next;
    });
  };

  const handleSelectChapter = (chapterName, mode, startIndex = 0) => {
    let selectedSet = [];
    if (chapterName === '__all__') {
      // Pick 20 random questions from entire bank
      selectedSet = [...questionsData].sort(() => 0.5 - Math.random()).slice(0, 20);
      setLastSession({ chapterName: '__all__', mode, startIndex: 0 });
      saveToLocalStorage('xigai_quiz_last_session', { chapterName: '__all__', mode, startIndex: 0 });
    } else if (chapterName.startsWith('__type__:')) {
      const targetType = chapterName.replace('__type__:', '');
      selectedSet = questionsData.filter(q => q.type === targetType);
      setLastSession({ chapterName, mode, startIndex });
      saveToLocalStorage('xigai_quiz_last_session', { chapterName, mode, startIndex });
    } else {
      // Pick questions belonging to specific chapter
      selectedSet = questionsData.filter(q => q.chapter === chapterName);
      setLastSession({ chapterName, mode, startIndex });
      saveToLocalStorage('xigai_quiz_last_session', { chapterName, mode, startIndex });
    }

    setQuizSet(selectedSet);
    setQuizMode(mode);
    setQuizStartIndex(startIndex);
    setQuizActive(true);
  };

  const handleSelectSpecialSet = (list, title) => {
    setQuizSet(list);
    setQuizMode('practice');
    setQuizStartIndex(0);
    setQuizActive(true);
  };

  const handleQuitQuiz = () => {
    setQuizActive(false);
  };

  // Render sub-views depending on activeTab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeView
            questions={questionsData}
            progress={progress}
            wrongQuestions={wrongQuestions}
            bookmarkedQuestions={bookmarkedQuestions}
            onSelectChapter={handleSelectChapter}
          />
        );
      case 'quiz':
        // If quiz tab is active but quizActive is false, show a select/resume view
        return (
          <div className="tab-view fade-in">
            <header className="ios-header">
              <span className="ios-header-subtitle">Practice Catalog</span>
              <h1 className="ios-header-title">练习中心</h1>
            </header>
            <div className="ios-content">
              {lastSession && (
                <div className="ios-card" style={{ padding: '20px', borderLeft: '4px solid var(--ios-blue)', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--ios-blue)', marginBottom: '6px' }}>继续上次的练习</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: '1.4' }}>
                    章节: {lastSession.chapterName === '__all__'
                      ? '随机快速刷题'
                      : lastSession.chapterName === '__type__:single'
                      ? '题型专项 · 单选题'
                      : lastSession.chapterName === '__type__:multi'
                      ? '题型专项 · 多选题'
                      : lastSession.chapterName === '__type__:judge'
                      ? '题型专项 · 判断题'
                      : lastSession.chapterName}<br />
                    模式: {lastSession.mode === 'memorize' ? '背题模式' : '顺序练习'}
                  </p>
                  <button 
                    className="ios-btn ios-btn-primary" 
                    onClick={() => handleSelectChapter(lastSession.chapterName, lastSession.mode, lastSession.startIndex || 0)}
                  >
                    ▶️ 继续练习
                  </button>
                </div>
              )}

              <div style={{ marginBottom: '10px', paddingLeft: '4px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600' }}>选择章节开始</h3>
              </div>

              <div className="ios-list">
                {/* Unique chapters list */}
                {Array.from(new Set(questionsData.map(q => q.chapter))).map((chName, idx) => {
                  const total = questionsData.filter(q => q.chapter === chName).length;
                  const done = questionsData.filter(q => q.chapter === chName && progress[q.id]).length;
                  return (
                    <div 
                      key={chName} 
                      className="ios-list-item"
                      onClick={() => {
                        const chQuestions = questionsData.filter(q => q.chapter === chName);
                        const firstUnanswered = chQuestions.findIndex(q => !progress[q.id]);
                        
                        if (done > 0 && done < total) {
                          if (window.confirm(`检测到您有未做完的题目，是否从第 ${firstUnanswered + 1} 题继续答题？\n【确定】接着做，【取消】重新开始`)) {
                            handleSelectChapter(chName, 'practice', firstUnanswered);
                          } else {
                            handleSelectChapter(chName, 'practice', 0);
                          }
                        } else {
                          handleSelectChapter(chName, 'practice', 0);
                        }
                      }}
                    >
                      <div className="ios-list-item-title">
                        <span style={{ color: 'var(--ios-blue)', marginRight: '6px', fontWeight: '600' }}>{chName.split(' · ')[0]}</span>
                        {chName.includes(' · ') ? `· ${chName.split(' · ').slice(1).join(' · ')}` : ''}
                      </div>
                      <div className="ios-list-item-meta">
                        <span style={{ fontSize: '12px', color: done === total ? 'var(--ios-green)' : 'var(--text-secondary)', fontWeight: '600' }}>
                          {done}/{total}
                        </span>
                        <span className="ios-chevron" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      case 'exam':
        return (
          <ExamView
            questions={questionsData}
            onSaveWrong={handleSaveWrong}
            onSaveProgress={handleSaveProgress}
            onExamActiveChange={setExamActive}
          />
        );
      case 'wrong':
        return (
          <WrongBookView
            questions={questionsData}
            wrongQuestions={wrongQuestions}
            bookmarkedQuestions={bookmarkedQuestions}
            onSaveWrong={handleSaveWrong}
            onSaveBookmark={handleSaveBookmark}
            onSelectSpecialSet={handleSelectSpecialSet}
          />
        );
      case 'search':
        return (
          <SearchView
            questions={questionsData}
            onSelectSpecialSet={handleSelectSpecialSet}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* If a quiz session is active, overlay it on top of the tab content */}
      {quizActive ? (
        <QuizCard
          questionSet={quizSet}
          mode={quizMode}
          startIndex={quizStartIndex}
          progress={progress}
          onSaveProgress={handleSaveProgress}
          wrongQuestions={wrongQuestions}
          onSaveWrong={handleSaveWrong}
          bookmarkedQuestions={bookmarkedQuestions}
          onSaveBookmark={handleSaveBookmark}
          onQuit={handleQuitQuiz}
        />
      ) : (
        <>
          {renderTabContent()}
          {!examActive && <NavBar activeTab={activeTab} setActiveTab={setActiveTab} />}
        </>
      )}
    </>
  );
}
