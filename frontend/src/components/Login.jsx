import React from 'react';
import Banner from './Banner.jsx';
import Brand from './Brand.jsx';

export default function Login({ session, error, busy, onLogin, onDemo, onRetry }) {
  function signIn(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onLogin(fields.get('email'), fields.get('password'));
  }

  const failure = new URLSearchParams(location.search).get('login');
  const oauthMessages = {
    denied: 'This Google account is not registered for the portal.',
    failed: 'Google sign-in was cancelled or could not be completed. Please try again.',
    unavailable: 'Google sign-in is not configured.',
  };
  return <div className="login-layout">
    <section className="login-cover">
      <Brand />
      <div className="login-intro"><p className="eyebrow">Student fee payment</p>
        <h1>Manage your academic fees.</h1>
        <p>View your bills, pay in instalments and keep track of every payment.</p>
      </div>
      <p className="cover-footer">Academic ERP · Finance Office</p>
    </section>
    <main className="login-main">
      <div className="login-card">
        <p className="eyebrow">Account access</p><h2>Sign in</h2>
        <p className="muted">Use your registered email and portal password, or sign in with Google.</p>
        {failure && oauthMessages[failure] && <Banner>{oauthMessages[failure]}</Banner>}
        {error && <Banner>{error}</Banner>}
        {!session && <button className="button secondary" type="button" onClick={onRetry}>Retry connection</button>}
        {session && <form className="password-form" onSubmit={signIn}>
          <label>Email address<input name="email" type="email" autoComplete="username" required maxLength={320} /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={72} /></label>
          <button className="button primary" disabled={busy}>Sign in</button>
          {session.googleEnabled && <small>First time? Sign in with Google to set a portal password.</small>}
        </form>}
        {session?.googleEnabled && <a className="button secondary google" href="/api/auth/google">Continue with Google</a>}
        {session && !session.googleEnabled && <p className="notice">Google sign-in is not configured.</p>}
        {session?.demoEnabled && <div className="demo">
          <p className="eyebrow">Local demo accounts</p>
          <button className="button secondary" disabled={busy} onClick={() => onDemo('student@example.test')}>Student · Anjali Kiran</button>
          <button className="button secondary" disabled={busy} onClick={() => onDemo('student2@example.test')}>Student · Ayush Raj</button>
          <button className="button secondary" disabled={busy} onClick={() => onDemo('admin@example.test')}>Finance administrator</button>
        </div>}
      </div>
    </main>
  </div>;
}
