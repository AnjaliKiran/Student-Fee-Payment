import React from 'react';
import Banner from './Banner.jsx';
import Brand from './Brand.jsx';

export default function Login({ session, error, onLogin, onRetry }) {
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
        <p className="muted">Use your registered Google account to access the fee portal.</p>
        {failure && oauthMessages[failure] && <Banner>{oauthMessages[failure]}</Banner>}
        {error && <Banner>{error}</Banner>}
        {!session && <button className="button secondary" type="button" onClick={onRetry}>Retry connection</button>}
        {session?.googleEnabled && <a className="button primary google" href="/api/auth/google">Continue with Google</a>}
        {session && !session.googleEnabled && <p className="notice">Google sign-in is not configured.</p>}
        {session?.demoEnabled && <div className="demo">
          <p className="eyebrow">Local demo accounts</p>
          <button className="button secondary" onClick={() => onLogin('student@example.test')}>Student · Aanya Rao</button>
          <button className="button secondary" onClick={() => onLogin('student2@example.test')}>Student · Rohan Shah</button>
          <button className="button secondary" onClick={() => onLogin('admin@example.test')}>Finance administrator</button>
        </div>}
      </div>
    </main>
  </div>;
}
