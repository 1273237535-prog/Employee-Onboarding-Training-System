'use client';

import Link from 'next/link';
import { ArrowLeft, CheckCircle2, RotateCcw, Trophy } from 'lucide-react';

export function ResultClient({ initialAttempt }) {
  const attempt = initialAttempt;
  const scoreStyle = { '--score': `${attempt.score}%` };

  return (
    <main className="mobile-page phone-shell">
      <div className="phone-status" aria-hidden="true">
        <span>9:41</span>
        <span className="phone-signal">● ●</span>
      </div>
      <div className="h5-topbar">
        <span className="h5-title">
          <img src="/brand/zqf-icon-clean.png" alt="" />
          通关结果
        </span>
      </div>

      <header className="mobile-header">
        <Link className="ghost-button" href="/learn">
          <ArrowLeft size={18} aria-hidden="true" />
          学习地图
        </Link>
        <span className={`status-pill ${attempt.passed ? 'passed' : 'failed'}`}>
          {attempt.passed ? '已达标' : '未达标'}
        </span>
      </header>

      <section className="result-card result-panel">
        <div className="result-summary">
          <div>
            <p className="eyebrow">{attempt.checkpointTitle}</p>
            <h1 className="task-title">{attempt.resultTitle}</h1>
            <p className="page-copy">{attempt.resultCopy}</p>
          </div>
          <div className="result-score" style={scoreStyle} aria-label={`本次得分 ${attempt.score} 分`}>
            <div>
              <strong>{attempt.score}</strong>
              <div className="eyebrow" style={{ textAlign: 'center' }}>
                /100
              </div>
            </div>
          </div>
        </div>
        <div className="metric-grid">
          <div className="metric-card stat-card">
            <strong>{attempt.passScore}</strong>
            <span>达标线</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{attempt.incorrectAnswers.length}</strong>
            <span>待复习</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{attempt.submittedAt}</strong>
            <span>提交时间</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="feedback-title">
        <div className="section-title">
          <h2 id="feedback-title">{attempt.passed ? '通关反馈' : '错题反馈'}</h2>
          <span className="eyebrow">{attempt.learnerName}</span>
        </div>
        {attempt.incorrectAnswers.length > 0 ? (
          <ul className="incorrect-list">
            {attempt.incorrectAnswers.map((answer) => (
              <li key={answer.questionId}>
                <strong>{answer.prompt}</strong>
                <p className="page-copy" style={{ marginTop: 6 }}>
                  {answer.explanation}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="material-block content-card">
            <h3>
              <Trophy size={17} aria-hidden="true" /> 本关已通过
            </h3>
            <p>系统已记录本次测验结果。返回学习地图后可以继续下一关。</p>
          </div>
        )}
      </section>

      <div className="sticky-action">
        <div className="sticky-action-inner">
          <Link className="secondary-button" href={`/learn/checkpoints/${attempt.checkpointId}/quiz`}>
            <RotateCcw size={18} aria-hidden="true" />
            重新测验
          </Link>
          <Link className="primary-button" href="/learn">
            <CheckCircle2 size={18} aria-hidden="true" />
            返回地图
          </Link>
        </div>
      </div>
    </main>
  );
}
