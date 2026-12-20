"use client";

import { useState } from "react";
import styles from "./page.module.css";

type Question = {
  id: number | string;
  title: string;
  description: string;
  type: string;
  entryId: string;
  options: string[];
  required?: boolean;
};

type FormData = {
  formAction: string;
  formTitle: string;
  formDescription: string;
  fbzx: string;
  pageHistory: string;
  questions: Question[];
};

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData | null>(null);

  // Submission State
  const [numResponses, setNumResponses] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [successCount, setSuccessCount] = useState(0);
  const [failCount, setFailCount] = useState(0);

  // Custom Answers specific to questions
  // string (for fixed answer) or 'Random'
  const [answersConfig, setAnswersConfig] = useState<Record<string, string>>({});
  const [collectsEmail, setCollectsEmail] = useState<boolean | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    setFormData(null);
    setAnswersConfig({});

    try {
      const res = await fetch("/api/parse-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze form");

      setFormData(data);
      if (typeof data.collectsEmail === 'boolean') {
        setCollectsEmail(data.collectsEmail);
      }

      // Initialize defaults to 'Random'
      const activeConfig: Record<string, string> = {};
      data.questions.forEach((q: Question) => {
        activeConfig[q.entryId] = "Random";
      });
      setAnswersConfig(activeConfig);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigChange = (entryId: string, val: string) => {
    setAnswersConfig(prev => ({ ...prev, [entryId]: val }));
  };

  const indianFirstNames = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun",
    "Reyansh", "Sai", "Ananya", "Diya", "Aadhya",
    "Ishaan", "Kabir", "Rohan", "Priya", "Neha",
    "Riya", "Pooja", "Sneha", "Rahul", "Amit",
    "Deepak", "Suresh", "Kavya", "Meera", "Lakshmi",
    "Vikram", "Karan", "Nisha", "Simran", "Mohit"
  ];

  const indianSurnames = [
    "Sharma", "Patel", "Singh", "Kumar", "Gupta",
    "Verma", "Joshi", "Mehta", "Shah", "Rao",
    "Nair", "Pillai", "Iyer", "Reddy", "Mishra",
    "Agarwal", "Bose", "Chatterjee", "Das", "Kapoor",
    "Malhotra", "Chopra", "Saxena", "Sinha", "Trivedi"
  ];

  // sharedIdentity carries the same name+age across both the form fields and the email for one response
  type Identity = { first: string; last: string; age: number };

  const generateRandomAnswer = (q: Question, identity: Identity) => {
    // 1. If question has defined options (radio, dropdown, checkbox, linear_scale), ALWAYS pick from options!
    if (q.options && q.options.length > 0) {
      if (q.type === 'checkbox' || q.type === 'checkbox_grid') {
        const count = Math.min(q.options.length, Math.floor(Math.random() * 2) + 1);
        const shuffled = [...q.options].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
      }
      return q.options[Math.floor(Math.random() * q.options.length)];
    }

    // 2. Free-form text questions (short_answer, paragraph)
    const titleLower = q.title.toLowerCase();

    // ── Name-field detection ──
    const isNameField = /\b(name|student|candidate|person|full\s*name)\b/i.test(titleLower);
    if (isNameField) {
      return `${identity.first} ${identity.last}`;
    }

    // ── Age-field detection ──
    const isAgeField = /\b(age|umur)\b/i.test(titleLower);
    if (isAgeField) {
      return `${identity.age}`;
    }

    // ── Phone / Mobile-field detection ──
    // Word boundary ensures "smartphone" or "headphone" is NOT matched as phone
    const isPhoneField = /\b(phone|mobile|contact|cell|whatsapp|ph\.?\s*no|mobile\s*no)\b/i.test(titleLower);
    if (isPhoneField) {
      const prefixes = ["6", "7", "8", "9"];
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      const rest = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join("");
      return `${prefix}${rest}`;
    }

    // ── Email field detection ──
    const isEmailField = /\b(email|mail)\b/i.test(titleLower);
    if (isEmailField) {
      return `${identity.first.toLowerCase()}${identity.last.toLowerCase()}${identity.age}@gmail.com`;
    }

    // ── Roll number / ID field detection ──
    const isRollNoField = /\b(roll|id|registration|reg|enrollment)\b/i.test(titleLower);
    if (isRollNoField) {
      return `${Math.floor(Math.random() * 89999) + 10000}`;
    }

    if (q.type === 'short_answer') {
      const words = [
        "Great session, very informative",
        "Interesting and interactive",
        "Good experience overall",
        "Excellent workshop",
        "Very clear explanations",
        "Fun and educational"
      ];
      return words[Math.floor(Math.random() * words.length)];
    }

    if (q.type === 'paragraph') {
      const phrases = [
        "I really enjoyed the session and found the hands-on activities very helpful.",
        "The pacing was good and the concepts were explained clearly.",
        "Great experience! Would definitely love to participate in more sessions like this.",
        "Everything was well organized and easy to understand."
      ];
      return phrases[Math.floor(Math.random() * phrases.length)];
    }

    if (q.type === 'linear_scale') {
      return "5";
    }

    return "Good";
  };

  const constructEntryPayload = (questions: Question[], identity: Identity) => {
    const entries: Record<string, any> = {};
    questions.forEach(q => {
      // Skip time questions only — they require special hour/minute format
      if (q.type === 'time') return;
      const config = answersConfig[q.entryId];
      if (config === 'Random') {
        entries[q.entryId] = generateRandomAnswer(q, identity);
      } else {
        entries[q.entryId] = config;
      }
    });
    return entries;
  };

  const handleGenerate = async () => {
    if (!formData) return;
    setIsSubmitting(true);
    setProgress(0);
    setSuccessCount(0);
    setFailCount(0);
    setSubmissionError(null);

    let successes = 0;
    let failures = 0;

    for (let i = 0; i < numResponses; i++) {
      // Generate one shared identity per response — used for name field + email
      const identity = {
        first: indianFirstNames[Math.floor(Math.random() * indianFirstNames.length)],
        last: indianSurnames[Math.floor(Math.random() * indianSurnames.length)],
        age: Math.floor(Math.random() * 43) + 18,
      };

      const payload = constructEntryPayload(formData.questions, identity);

      // Build email from the same identity
      let autoEmail: string | undefined = undefined;
      if (collectsEmail === true) {
        autoEmail = `${identity.first.toLowerCase()}${identity.last.toLowerCase()}${identity.age}@gmail.com`;
      }

      try {
        const res = await fetch("/api/submit-form", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            formAction: formData.formAction,
            fbzx: formData.fbzx,
            pageHistory: formData.pageHistory,
            emailAddress: autoEmail,
            entries: payload
          })
        });

        if (res.ok) {
          successes++;
        } else {
          failures++;
          const errData = await res.json().catch(() => ({}));
          setSubmissionError(errData.error || "Submission failed");
        }

      } catch (e: any) {
        failures++;
        setSubmissionError(e.message || "Network error submitting response");
      }

      setSuccessCount(successes);
      setFailCount(failures);
      setProgress(Math.floor(((i + 1) / numResponses) * 100));

      // Delay to avoid strict rate limiting (simulate human speed partly)
      // Normally we'd want this longer, but for the MVP 500ms is fine
      await new Promise(r => setTimeout(r, 500));
    }

    setIsSubmitting(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple mock authentication
    if (username.length > 2 && password.length > 2) {
      setIsLoggedIn(true);
      setLoginError("");
    } else {
      setLoginError("Please enter a valid username and password.");
    }
  };

  if (!isLoggedIn) {
    return (
      <main className="container flex justify-center items-center" style={{ minHeight: '80vh' }}>
        <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '400px' }}>
          <h2 className="text-center" style={{ marginBottom: '8px' }}>Response Build</h2>
          <p className="text-center" style={{ marginBottom: '32px' }}>Login to access the generator</p>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)' }}>Full Name (First &amp; Surname)</label>
              <input
                type="text"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e.g. Rahul Sharma"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)' }}>Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter any password"
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--surface-border)', background: 'rgba(15, 23, 42, 0.6)', color: 'var(--text-main)', fontFamily: 'Outfit, sans-serif', fontSize: '1rem', outline: 'none'
                }}
              />
            </div>

            {loginError && <p className="text-error">{loginError}</p>}

            <button type="submit" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Login to Dashboard
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="text-center mb-4">
        <h1 className="animate-fade-in">Response Build</h1>
        <p className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
          Instantly generate large-scale responses for your Google Forms.
        </p>
      </div>

      {!formData && (
        <div className="glass-panel animate-fade-in" style={{ animationDelay: '0.2s', maxWidth: '600px', margin: '0 auto' }}>
          <h2 className="text-center">Start Generating</h2>
          <div className="flex flex-col gap-4">
            <input
              type="url"
              placeholder="Paste Google Form Link here (https://docs.google.com/forms/...)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
            />
            <button
              className="btn btn-primary"
              onClick={handleAnalyze}
              disabled={loading || !url}
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" style={{ width: 20, height: 20, animation: 'spin 1s linear infinite' }}>
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Analyzing Form...
                </>
              ) : "Analyze Form"}
            </button>
            {error && <p className="text-error text-center">{error}</p>}
          </div>
        </div>
      )}

      {formData && (
        <div className="flex flex-col gap-4 mt-8">
          <div className="glass-panel animate-fade-in">
            <h2>{formData.formTitle}</h2>
            {formData.formDescription && <p>{formData.formDescription}</p>}

            <div className="mt-8">
              <h3>Configure Form</h3>

              <div className="question-card" style={{ marginBottom: '24px', borderColor: 'var(--primary)' }}>
                <span className="question-type" style={{ background: 'rgba(59, 130, 246, 0.15)', color: 'var(--primary)' }}>FORM SETTING</span>
                <h4 className="question-title mt-2">Does this form collect email addresses?</h4>
                <p style={{ fontSize: '0.9rem', marginBottom: '16px', color: 'var(--text-muted)' }}>Check your Google Form settings → Responses → Collect email addresses. They not generate Verified email.</p>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    onClick={() => setCollectsEmail(true)}
                    style={{
                      padding: '8px 24px', borderRadius: '8px', border: '2px solid',
                      borderColor: collectsEmail === true ? 'var(--primary)' : 'var(--surface-border)',
                      background: collectsEmail === true ? 'rgba(59,130,246,0.15)' : 'transparent',
                      color: collectsEmail === true ? 'var(--primary)' : 'var(--text-muted)',
                      cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s'
                    }}
                  >✅ Yes</button>
                  <button
                    onClick={() => setCollectsEmail(false)}
                    style={{
                      padding: '8px 24px', borderRadius: '8px', border: '2px solid',
                      borderColor: collectsEmail === false ? '#ef4444' : 'var(--surface-border)',
                      background: collectsEmail === false ? 'rgba(239,68,68,0.1)' : 'transparent',
                      color: collectsEmail === false ? '#ef4444' : 'var(--text-muted)',
                      cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s'
                    }}
                  >❌ No</button>
                </div>
                {collectsEmail === true && (
                  <p style={{ marginTop: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', background: 'rgba(59,130,246,0.07)', padding: '8px 12px', borderRadius: '6px' }}>
                    📧 Auto-generates per response, e.g. <strong>rahulsharma34@gmail.com</strong>
                  </p>
                )}
              </div>

              <h3>Configure Form Questions</h3>
              <p>Choose what type of data to generate for each field.</p>
              <div className="mt-4">
                {formData.questions.map((q, idx) => (
                  <div key={q.id} className="question-card">
                    <span className="question-type">{q.type.replace('_', ' ')}</span>
                    <h4 className="question-title">{q.title}</h4>

                    <div className="mt-2 flex gap-4 items-center">
                      <select
                        value={answersConfig[q.entryId] === 'Random' ? 'Random' : 'Custom'}
                        onChange={(e) => {
                          if (e.target.value === 'Random') handleConfigChange(q.entryId, 'Random');
                          else handleConfigChange(q.entryId, '');
                        }}
                        style={{ width: '200px', marginBottom: 0 }}
                      >
                        <option value="Random">Random Value</option>
                        <option value="Custom">Fixed Custom Value</option>
                      </select>

                      {answersConfig[q.entryId] !== 'Random' && (
                        q.options && q.options.length > 0 ? (
                          <select
                            value={answersConfig[q.entryId]}
                            onChange={(e) => handleConfigChange(q.entryId, e.target.value)}
                            style={{ marginBottom: 0, flex: 1 }}
                          >
                            <option value="">-- Select Option --</option>
                            {q.options.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            placeholder="Enter fixed answer..."
                            value={answersConfig[q.entryId]}
                            onChange={(e) => handleConfigChange(q.entryId, e.target.value)}
                            style={{ marginBottom: 0, flex: 1 }}
                          />
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-panel animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <h2>Execution Settings</h2>
            <div className="flex gap-4 items-center">
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)' }}>Number of Responses</label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={numResponses}
                  onChange={e => setNumResponses(parseInt(e.target.value) || 1)}
                  disabled={isSubmitting}
                />
              </div>
              <button
                className="btn btn-success"
                style={{ marginTop: '20px', padding: '12px 32px' }}
                onClick={handleGenerate}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Generating..." : "Generate Responses"}
              </button>
            </div>

            {(isSubmitting || progress > 0) && (
              <div className="mt-8">
                <div className="flex justify-between">
                  <span>Progress: {progress}%</span>
                  <span>
                    <span className="text-success">{successCount} Success</span> |
                    <span className="text-error" style={{ marginLeft: '8px' }}>{failCount} Failed</span>
                  </span>
                </div>
                <div className="progress-container">
                  <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                </div>
                {submissionError && failCount > 0 && (
                  <div style={{ marginTop: '12px', padding: '12px 16px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.9rem' }}>
                    ⚠️ {submissionError}
                  </div>
                )}
              </div>
            )}

            {progress === 100 && !isSubmitting && (
              <div className="mt-4 text-center">
                <p className="text-success"><strong>Generation Complete!</strong></p>
                <a href={url} target="_blank" rel="noreferrer" className="btn" style={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', color: 'white', marginTop: '12px' }}>
                  Open Google Form to view results
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Basic Keyframe polyfill inline to prevent needing an external CSS spin class setup just specifically for this SVG */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}} />
    </main>
  );
}
