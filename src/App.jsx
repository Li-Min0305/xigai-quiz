import { useState, useCallback, useMemo } from 'react';
import './App.css';
import {
  QUESTIONS,
  QUESTION_BY_ID,
  CHAPTERS,
  CHAPTER_MAP,
  sampleRandomQuestions,
  getSessionDisplayName,
} from './data/questionIndex';

import NavBar from './components/NavBar';
import HomeView from './components/HomeView';
import QuizCard from './components/QuizCard';
import ExamView from './components/ExamView';
import WrongBookView from './components/WrongBookView';
import SearchView from './components/SearchView';
import ActionSheet from './components/ActionSheet';
import { PlayIcon } from './components/Icons';

const STORAGE_KEYS = {
  progress: 'xigai_quiz_progress',
  wrong: 'xigai_quiz_wrong',
  bookmarks: 'xigai_quiz_bookmarks',
  lastSession: 'xigai_quiz_last_session',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (e) {
    console.error(`Failed to load ${key} from localStorage`, e);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save ${key} to localStorage`, e);
  }
}

function readValidIdMap(key) {
  const raw = readStorage(key, {});
  if (!raw || typeof raw !== 'object') return {};
  const cleaned = {};
  let removed = false;
  for (const id of Object.keys(raw)) {
    if (raw[id] && QUESTION_BY_ID[id]) {
      cleaned[id] = true;
    } else {
      removed = true;
    }
  }
  if (removed) writeStorage(key, cleaned);
  return cleaned;
}

function readValidLastSession(key) {
  const raw = readStorage(key, null);
  if (!raw || typeof raw !== 'object' || !raw.chapterName) return null;
  const { chapterName } = raw;
  if (
    chapterName === '__all__' ||
    chapterName.startsWith('__type__:') ||
    Boolean(CHAPTER_MAP[chapterName])
  ) {
    return raw;
  }
  writeStorage(key, null);
  return null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');

  // Lazy-initialized localStorage states (no mount flash)
  const [progress, setProgress] = useState(() => readValidIdMap(STORAGE_KEYS.progress));
  const [wrongQuestions, setWrongQuestions] = useState(() => readValidIdMap(STORAGE_KEYS.wrong));
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState(() =>
    readValidIdMap(STORAGE_KEYS.bookmarks)
  );
  const [lastSession, setLastSession] = useState(() =>
    readValidLastSession(STORAGE_KEYS.lastSession)
  );

  // Active quiz session state
  const [quizActive, setQuizActive] = useState(false);
  const [quizSet, setQuizSet] = useState([]);
  const [quizMode, setQuizMode] = useState('practice');
  const [quizStartIndex, setQuizStartIndex] = useState(0);
  const [examActive, setExamActive] = useState(false);

  // Resume ActionSheet state for Practice Catalog
  const [pendingChapter, setPendingChapter] = useState(null);

  const handleSaveProgress = useCallback((qId) => {
    setProgress((prev) => {
      if (prev[qId]) return prev;
      const next = { ...prev, [qId]: true };
      writeStorage(STORAGE_KEYS.progress, next);
      return next;
    });
  }, []);

  const handleSaveWrong = useCallback((qId, isWrong) => {
    setWrongQuestions((prev) => {
      if (isWrong && prev[qId]) return prev;
      if (!isWrong && !prev[qId]) return prev;
      const next = { ...prev };
      if (isWrong) {
        next[qId] = true;
      } else {
        delete next[qId];
      }
      writeStorage(STORAGE_KEYS.wrong, next);
      return next;
    });
  }, []);

  const handleBatchSaveExamResult = useCallback((practicedIds = [], wrongIds = []) => {
    if (practicedIds.length > 0) {
      setProgress((prev) => {
        const next = { ...prev };
        let changed = false;
        for (let i = 0; i < practicedIds.length; i += 1) {
          const id = practicedIds[i];
          if (!next[id]) {
            next[id] = true;
            changed = true;
          }
        }
        if (!changed) return prev;
        writeStorage(STORAGE_KEYS.progress, next);
        return next;
      });
    }

    if (wrongIds.length > 0) {
      setWrongQuestions((prev) => {
        const next = { ...prev };
        let changed = false;
        for (let i = 0; i < wrongIds.length; i += 1) {
          const id = wrongIds[i];
          if (!next[id]) {
            next[id] = true;
            changed = true;
          }
        }
        if (!changed) return prev;
        writeStorage(STORAGE_KEYS.wrong, next);
        return next;
      });
    }
  }, []);

  const handleClearAllWrong = useCallback(() => {
    setWrongQuestions({});
    writeStorage(STORAGE_KEYS.wrong, {});
  }, []);

  const handleSaveBookmark = useCallback((qId) => {
    setBookmarkedQuestions((prev) => {
      const next = { ...prev };
      if (next[qId]) {
        delete next[qId];
      } else {
        next[qId] = true;
      }
      writeStorage(STORAGE_KEYS.bookmarks, next);
      return next;
    });
  }, []);

  const handleSelectChapter = useCallback((chapterName, mode = 'practice', startIndex = 0) => {
    let selectedSet;
    let session;

    if (chapterName === '__all__') {
      selectedSet = sampleRandomQuestions(QUESTIONS, 20);
      session = { chapterName: '__all__', mode, startIndex: 0 };
    } else if (chapterName.startsWith('__type__:')) {
      const targetType = chapterName.slice('__type__:'.length);
      selectedSet = QUESTIONS.filter((q) => q.type === targetType);
      session = { chapterName, mode, startIndex };
    } else {
      selectedSet = CHAPTER_MAP[chapterName] || [];
      session = { chapterName, mode, startIndex };
    }

    setLastSession(session);
    writeStorage(STORAGE_KEYS.lastSession, session);
    setQuizSet(selectedSet);
    setQuizMode(mode);
    setQuizStartIndex(startIndex);
    setQuizActive(true);
  }, []);

  const handleSelectSpecialSet = useCallback((list) => {
    setQuizSet(list);
    setQuizMode('practice');
    setQuizStartIndex(0);
    setQuizActive(true);
  }, []);

  const handleQuitQuiz = useCallback(() => {
    setQuizActive(false);
  }, []);

  const chapterProgressMap = useMemo(() => {
    const map = Object.create(null);
    for (let i = 0; i < CHAPTERS.length; i += 1) {
      const ch = CHAPTERS[i];
      let done = 0;
      let firstUnanswered = -1;
      for (let j = 0; j < ch.questions.length; j += 1) {
        if (progress[ch.questions[j].id]) {
          done += 1;
        } else if (firstUnanswered === -1) {
          firstUnanswered = j;
        }
      }
      map[ch.name] = { done, total: ch.total, firstUnanswered };
    }
    return map;
  }, [progress]);

  const handleChapterRowClick = useCallback(
    (chName) => {
      const stats = chapterProgressMap[chName];
      if (stats && stats.done > 0 && stats.done < stats.total && stats.firstUnanswered >= 0) {
        setPendingChapter({
          name: chName,
          firstUnanswered: stats.firstUnanswered,
          done: stats.done,
          total: stats.total,
        });
      } else {
        handleSelectChapter(chName, 'practice', 0);
      }
    },
    [chapterProgressMap, handleSelectChapter]
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeView
            questions={QUESTIONS}
            progress={progress}
            wrongQuestions={wrongQuestions}
            bookmarkedQuestions={bookmarkedQuestions}
            onSelectChapter={handleSelectChapter}
          />
        );
      case 'quiz':
        return (
          <div className="tab-view fade-in">
            <header className="ios-header">
              <span className="ios-header-subtitle">Practice Catalog</span>
              <h1 className="ios-header-title">练习中心</h1>
            </header>
            <div className="ios-content">
              {lastSession && (
                <div
                  className="ios-card"
                  style={{
                    padding: '18px',
                    borderLeft: '3px solid var(--ios-blue)',
                    marginBottom: '20px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px',
                    }}
                  >
                    <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--ios-blue)' }}>
                      继续上次练习
                    </h3>
                    <span className="ios-badge ios-badge-blue">
                      {lastSession.mode === 'memorize' ? '背题模式' : '顺序练习'}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-secondary)',
                      marginBottom: '14px',
                      lineHeight: '1.45',
                    }}
                  >
                    {getSessionDisplayName(lastSession.chapterName)}
                  </p>
                  <button
                    type="button"
                    className="ios-btn ios-btn-primary"
                    onClick={() =>
                      handleSelectChapter(
                        lastSession.chapterName,
                        lastSession.mode,
                        lastSession.startIndex || 0
                      )
                    }
                  >
                    <PlayIcon size={16} filled />
                    <span>继续练习</span>
                  </button>
                </div>
              )}

              <div style={{ marginBottom: '10px', paddingLeft: '4px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  按章节练习
                </h3>
              </div>

              <div className="ios-list">
                {CHAPTERS.map((ch) => {
                  const stats = chapterProgressMap[ch.name] || { done: 0, total: ch.total };
                  const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                  const isComplete = stats.done === stats.total && stats.total > 0;
                  return (
                    <div
                      key={ch.name}
                      className="ios-list-item"
                      role="button"
                      tabIndex={0}
                      onClick={() => handleChapterRowClick(ch.name)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleChapterRowClick(ch.name);
                        }
                      }}
                    >
                      <div className="ios-list-item-main">
                        <div className="ios-list-item-title">
                          <span
                            style={{
                              color: 'var(--ios-blue)',
                              marginRight: '6px',
                              fontWeight: '600',
                            }}
                          >
                            {ch.prefix}
                          </span>
                          {ch.title ? `· ${ch.title}` : ''}
                        </div>
                        <div className="chapter-mini-bar">
                          <div
                            className={`chapter-mini-bar-fill ${isComplete ? 'complete' : ''}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="ios-list-item-meta">
                        <span
                          className="tabular-nums"
                          style={{
                            fontSize: '12px',
                            color: isComplete ? 'var(--ios-green)' : 'var(--text-secondary)',
                            fontWeight: '600',
                          }}
                        >
                          {stats.done}/{stats.total}
                        </span>
                        <span className="ios-chevron" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <ActionSheet
              open={Boolean(pendingChapter)}
              onClose={() => setPendingChapter(null)}
              title={pendingChapter ? pendingChapter.name : ''}
              subtitle={
                pendingChapter
                  ? `已完成 ${pendingChapter.done}/${pendingChapter.total} 题，请选择开始位置`
                  : ''
              }
              actions={
                pendingChapter
                  ? [
                      {
                        label: `从第 ${pendingChapter.firstUnanswered + 1} 题继续`,
                        sublabel: '跳转到首道未作答题目',
                        variant: 'primary',
                        onClick: () => {
                          const target = pendingChapter;
                          setPendingChapter(null);
                          handleSelectChapter(target.name, 'practice', target.firstUnanswered);
                        },
                      },
                      {
                        label: '从第 1 题重新开始',
                        variant: 'secondary',
                        onClick: () => {
                          const target = pendingChapter;
                          setPendingChapter(null);
                          handleSelectChapter(target.name, 'practice', 0);
                        },
                      },
                      { label: '取消', variant: 'cancel' },
                    ]
                  : []
              }
            />
          </div>
        );
      case 'exam':
        return (
          <ExamView
            questions={QUESTIONS}
            onSaveWrong={handleSaveWrong}
            onSaveProgress={handleSaveProgress}
            onBatchSaveExamResult={handleBatchSaveExamResult}
            onExamActiveChange={setExamActive}
          />
        );
      case 'wrong':
        return (
          <WrongBookView
            questions={QUESTIONS}
            wrongQuestions={wrongQuestions}
            bookmarkedQuestions={bookmarkedQuestions}
            onSaveWrong={handleSaveWrong}
            onSaveBookmark={handleSaveBookmark}
            onClearAllWrong={handleClearAllWrong}
            onSelectSpecialSet={handleSelectSpecialSet}
          />
        );
      case 'search':
        return (
          <SearchView
            questions={QUESTIONS}
            onSelectSpecialSet={handleSelectSpecialSet}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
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
