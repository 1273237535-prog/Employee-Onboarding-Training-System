'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ClipboardCheck, SendHorizontal } from 'lucide-react';

function optionLetter(index) {
  return String.fromCharCode(65 + index);
}

const moduleLabels = {
  culture: '企业文化测验',
  brand_business: '品牌业务测验',
  operating_principles: '做事原则测验',
  user_service: '用户服务测验',
  learning_ecosystem: '学习生态测验',
  final: '综合通关测验',
};

export function QuizClient({ checkpoint }) {
  const router = useRouter();
  const [selections, setSelections] = useState({});
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const questions = checkpoint.quiz.questions;
  const answeredCount = questions.filter((question) => (selections[question.id] ?? []).length > 0).length;
  const allAnswered = answeredCount === questions.length;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);

  function toggleAnswer(question, optionId) {
    setReviewing(false);
    setSelections((current) => {
      const selected = current[question.id] ?? [];
      if (question.type === 'single') {
        return { ...current, [question.id]: [optionId] };
      }
      const nextSelected = selected.includes(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId];
      return { ...current, [question.id]: nextSelected };
    });
  }

  function requestSubmit() {
    if (!allAnswered) return;
    setReviewing(true);
  }

  async function confirmSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const response = await fetch(`/api/checkpoints/${checkpoint.id}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selections }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '测验提交失败，请稍后重试。');
      }

      router.push(`/learn/results/${payload.attemptId || payload.id}`);
    } catch (error) {
      setSubmitError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <main className="mobile-page phone-shell">
      <div className="phone-status" aria-hidden="true">
        <span>9:41</span>
        <span className="phone-signal">● ●</span>
      </div>
      <div className="h5-topbar">
        <span className="h5-title">
          <img src="/brand/zqf-icon-clean.png" alt="" />
          关卡考试
        </span>
      </div>

      <header className="mobile-header">
        <button className="ghost-button" type="button" onClick={() => router.push(`/learn/checkpoints/${checkpoint.id}`)}>
          <ArrowLeft size={18} aria-hidden="true" />
          返回材料
        </button>
        <span className="status-pill">
          {answeredCount}/{questions.length} 已答
        </span>
      </header>

      <section className="exam-header task-panel">
        <span className="status-pill current">
          <ClipboardCheck size={14} aria-hidden="true" />
          {moduleLabels[checkpoint.moduleType] ?? '关卡测验'}
        </span>
        <h1 className="task-title">{checkpoint.title}</h1>
        <p className="page-copy">达到 {checkpoint.passScore} 分即可通关。单选题点选一个答案，多选题可选择多个答案。</p>
        <div className="section-title">
          <span className="eyebrow">答题进度</span>
          <span className="eyebrow">{progressPercent}%</span>
        </div>
        <div className="progress-strip" aria-label={`答题进度 ${progressPercent}%`}>
          <span style={{ width: `${progressPercent}%` }} />
        </div>
      </section>

      <section className="question-list" aria-label="测验题目" style={{ marginTop: 14 }}>
        {questions.map((question, questionIndex) => (
          <article className="question-card quiz-card" key={question.id}>
            <div className="task-topline" style={{ marginBottom: 8 }}>
              <span className="status-pill">第 {questionIndex + 1} 题</span>
              <span className="status-pill">{question.type === 'multiple' ? '多选' : '单选'}</span>
            </div>
            <h2>{question.prompt}</h2>
            <div className="answer-grid">
              {question.options.map((option, optionIndex) => {
                const selected = (selections[question.id] ?? []).includes(option.id);
                return (
                  <button
                    className="answer-option"
                    type="button"
                    aria-pressed={selected}
                    key={option.id}
                    onClick={() => toggleAnswer(question, option.id)}
                  >
                    <span className="answer-key">{optionLetter(optionIndex)}</span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      {reviewing ? (
        <section className="review-box" aria-live="polite">
          <strong>确认提交本次测验？</strong>
          <p className="page-copy" style={{ marginTop: 8 }}>
            系统会记录本次答题和测验成绩。未达标时可以重新学习后再次测验。
          </p>
          <button className="primary-button" type="button" onClick={confirmSubmit} style={{ width: '100%', marginTop: 12 }}>
            <CheckCircle2 size={18} aria-hidden="true" />
            {submitting ? '提交中' : '确认提交'}
          </button>
          {submitError ? (
            <p className="page-copy" style={{ color: 'var(--red)', marginTop: 8 }}>
              {submitError}
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="sticky-action">
        <div className="sticky-action-inner">
          <button className="secondary-button" type="button" onClick={() => router.push(`/learn/checkpoints/${checkpoint.id}`)}>
            继续学习
          </button>
          <button className="primary-button" type="button" disabled={!allAnswered} onClick={requestSubmit}>
            提交测验
            <SendHorizontal size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </main>
  );
}
