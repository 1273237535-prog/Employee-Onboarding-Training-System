'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  SendHorizontal,
} from 'lucide-react';

const typeLabels = {
  fill_blank: '填空题',
  single_choice: '单选题',
  multiple_choice: '多选题',
  subjective: '主观题',
};

function isTextQuestion(question) {
  return question.type === 'fill_blank' || question.type === 'subjective';
}

function emptyAnswerFor(question) {
  if (isTextQuestion(question)) return { text: '' };
  return { optionKeys: [] };
}

function isAnswered(question, answer) {
  if (!answer) return false;
  if (isTextQuestion(question)) return typeof answer.text === 'string' && answer.text.trim().length > 0;
  return Array.isArray(answer.optionKeys) && answer.optionKeys.length > 0;
}

function formatApiError(payload, fallback) {
  if (payload?.details?.missingQuestionIds?.length) {
    return `还有 ${payload.details.missingQuestionIds.length} 题未完成，请补齐后再提交。`;
  }
  return payload?.error || fallback;
}

function QuestionInput({ question, answer, onChange }) {
  if (question.type === 'fill_blank') {
    return (
      <label className="answer-text-field">
        <span>填写答案</span>
        <input
          value={answer?.text ?? ''}
          onChange={(event) => onChange({ text: event.target.value })}
          placeholder="请输入完整答案"
        />
      </label>
    );
  }

  if (question.type === 'subjective') {
    return (
      <label className="answer-text-field">
        <span>主观说明</span>
        <textarea
          value={answer?.text ?? ''}
          onChange={(event) => onChange({ text: event.target.value })}
          placeholder="结合真实工作场景写下判断、做法和依据"
          rows={5}
        />
      </label>
    );
  }

  return (
    <div className="answer-grid">
      {(question.options ?? []).map((option) => {
        const selected = (answer?.optionKeys ?? []).includes(option.id);
        return (
          <button
            className="answer-option"
            type="button"
            aria-pressed={selected}
            key={option.id}
            onClick={() => {
              if (question.type === 'single_choice') {
                onChange({ optionKeys: [option.id] });
                return;
              }
              const currentKeys = answer?.optionKeys ?? [];
              const optionKeys = selected
                ? currentKeys.filter((key) => key !== option.id)
                : [...currentKeys, option.id];
              onChange({ optionKeys });
            }}
          >
            <span className="answer-key">{option.id}</span>
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function QuizClient({ checkpointId, initialCheckpoint = null }) {
  const router = useRouter();
  const [checkpoint, setCheckpoint] = useState(initialCheckpoint);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(!initialCheckpoint);
  const [loadError, setLoadError] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (initialCheckpoint || !checkpointId) return;
    let active = true;
    setLoading(true);
    setLoadError('');

    fetch(`/api/formal/checkpoints/${checkpointId}/quiz`, { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(formatApiError(payload, '测验加载失败。'));
        return payload;
      })
      .then((payload) => {
        if (active) setCheckpoint(payload);
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [checkpointId, initialCheckpoint]);

  const questions = checkpoint?.questions ?? checkpoint?.quiz?.questions ?? [];
  const answeredCount = useMemo(
    () => questions.filter((question) => isAnswered(question, answers[question.id])).length,
    [answers, questions],
  );
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const progressPercent = questions.length === 0 ? 0 : Math.round((answeredCount / questions.length) * 100);
  const questionTypeSummary = useMemo(() => {
    const counts = new Map();
    for (const question of questions) counts.set(question.type, (counts.get(question.type) ?? 0) + 1);
    return [...counts.entries()].map(([type, count]) => `${typeLabels[type] ?? type} ${count}`).join(' · ');
  }, [questions]);

  function setAnswer(question, value) {
    setReviewing(false);
    setSubmitError('');
    setAnswers((current) => ({
      ...current,
      [question.id]: value ?? emptyAnswerFor(question),
    }));
  }

  function requestSubmit() {
    if (!allAnswered) return;
    setReviewing(true);
  }

  async function confirmSubmit() {
    if (submitting || !checkpoint) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const response = await fetch(`/api/formal/checkpoints/${checkpoint.id}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(formatApiError(payload, '测验提交失败，请稍后重试。'));
      }

      router.push(`/learn/results/${payload.attemptId || payload.id}`);
    } catch (error) {
      setSubmitError(error.message);
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <LoaderCircle className="spin-icon" size={24} aria-hidden="true" />
          <h1>正在加载正式题库</h1>
          <p>系统正在读取 `/api/formal/checkpoints/{checkpointId}/quiz`。</p>
        </section>
      </main>
    );
  }

  if (loadError || !checkpoint) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <h1>测验暂不可用</h1>
          <p>{loadError || '未找到该 checkpoint。'}</p>
          <div className="action-row">
            <button className="secondary-button" type="button" onClick={() => router.refresh()}>
              <RotateCcw size={17} aria-hidden="true" />
              重试
            </button>
            <button className="primary-button" type="button" onClick={() => router.push('/learn')}>
              返回学习地图
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mobile-page formal-page-shell formal-quiz-shell">
      <header className="mobile-header">
        <button className="ghost-button" type="button" onClick={() => router.push('/learn')}>
          <ArrowLeft size={18} aria-hidden="true" />
          学习地图
        </button>
        <span className="status-pill">
          {answeredCount}/{questions.length} 已答
        </span>
      </header>

      <section className="exam-header task-panel">
        <span className="status-pill current">
          <FileText size={14} aria-hidden="true" />
          正式题库
        </span>
        <h1 className="task-title">{checkpoint.title}</h1>
        <p className="page-copy">
          达标线 {checkpoint.passScore} 分。分数和通关判断以后端返回为准；主观题提交后进入人工复核。
        </p>
        <div className="quiz-meta-row">
          <span>{questions.length} 题</span>
          <span>{questionTypeSummary}</span>
        </div>
        <div className="section-title">
          <span className="eyebrow">答题进度</span>
          <span className="eyebrow">{progressPercent}%</span>
        </div>
        <div className="progress-strip" aria-label={`答题进度 ${progressPercent}%`}>
          <span style={{ width: `${progressPercent}%` }} />
        </div>
      </section>

      <section className="question-list" aria-label="正式题库测验题目">
        {questions.map((question, questionIndex) => (
          <article className="question-card quiz-card" key={question.id}>
            <div className="task-topline">
              <span className="status-pill">第 {questionIndex + 1} 题</span>
              <span className="status-pill">{typeLabels[question.type] ?? question.type}</span>
              <span className="status-pill">{question.score} 分</span>
            </div>
            <h2>{question.prompt}</h2>
            <QuestionInput question={question} answer={answers[question.id]} onChange={(value) => setAnswer(question, value)} />
          </article>
        ))}
      </section>

      {reviewing ? (
        <section className="review-box assessment-submit-confirm" aria-live="polite">
          <strong>确认提交本次正式测验？</strong>
          <p className="page-copy">
            客观题会立即评分；主观题会创建人工复核记录，复核通过后才算本关完成。
          </p>
          <button className="primary-button" type="button" onClick={confirmSubmit} disabled={submitting}>
            <CheckCircle2 size={18} aria-hidden="true" />
            {submitting ? '提交中' : '确认提交'}
          </button>
          {submitError ? (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          ) : null}
        </section>
      ) : null}

      {!allAnswered ? (
        <div className="assessment-progress-hint" aria-live="polite">
          还有 {questions.length - answeredCount} 题未完成，请继续作答。
        </div>
      ) : null}

      <div className="sticky-action">
        <div className="sticky-action-inner">
          <button className="secondary-button" type="button" onClick={() => router.push('/learn')}>
            继续学习
          </button>
          <button className="primary-button" type="button" disabled={!allAnswered || submitting} onClick={requestSubmit}>
            提交测验
            <SendHorizontal size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {questions.some((question) => question.type === 'subjective') ? (
        <aside className="manual-review-note">
          <MessageSquareText size={18} aria-hidden="true" />
          <span>本关包含主观题，提交后可能显示“待人工复核”。</span>
        </aside>
      ) : null}
    </main>
  );
}
