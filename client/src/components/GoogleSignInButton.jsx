import { useEffect, useRef, useState } from 'react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function GoogleLogoSvg() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function GoogleSignInButton({ role = 'attendee', onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const buttonHostRef = useRef(null);
  const roleRef = useRef(role);
  roleRef.current = role;

  const [googleClientId, setGoogleClientId] = useState(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const [checkingConfig, setCheckingConfig] = useState(false);

  async function fetchGoogleConfig() {
    const res = await api.get('/auth/google-config', { params: { t: Date.now() } });
    return res.data?.data;
  }

  useEffect(() => {
    let cancelled = false;
    fetchGoogleConfig()
      .then((cfg) => {
        if (cancelled) return;
        if (cfg?.enabled && cfg?.clientId) {
          setGoogleClientId(cfg.clientId);
          onError?.('');
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!googleClientId) return undefined;

    function initGoogleButton() {
      if (!window.google?.accounts?.id || !buttonHostRef.current) return;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setBusy(true);
          try {
            const loggedUser = await loginWithGoogle(response.credential, roleRef.current);
            onSuccess?.(loggedUser);
          } catch (err) {
            onError?.(extractErrorMessage(err, 'Google Sign-In failed.'));
          } finally {
            setBusy(false);
          }
        },
      });

      const buttonWidth = Math.min(Math.max(buttonHostRef.current.offsetWidth || 340, 240), 400);
      buttonHostRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonHostRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: buttonWidth,
      });
      setGsiReady(true);
    }

    function handleScriptError() {
      onError?.('Could not load Google Sign-In script. Check your internet connection or ad-blocker and try again.');
    }

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return undefined;
    }

    let script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = GSI_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', initGoogleButton);
    script.addEventListener('error', handleScriptError);
    return () => {
      script.removeEventListener('load', initGoogleButton);
      script.removeEventListener('error', handleScriptError);
    };
  }, [googleClientId]);

  async function handleUnconfiguredClick() {
    setCheckingConfig(true);
    try {
      const cfg = await fetchGoogleConfig();
      if (cfg?.enabled && cfg?.clientId) {
        onError?.('');
        setGoogleClientId(cfg.clientId);
        return;
      }
      onError?.(
        'Google Sign-In needs a Google OAuth Web Client ID. Add GOOGLE_CLIENT_ID to your .env file and restart the backend server.'
      );
    } catch (err) {
      onError?.(extractErrorMessage(err, 'Could not reach the backend server. Please make sure the backend is running.'));
    } finally {
      setCheckingConfig(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          margin: '18px 0',
          color: 'var(--text-muted)',
          fontSize: '0.82rem',
        }}
      >
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span>or</span>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      </div>

      {googleClientId ? (
        <div style={{ opacity: busy ? 0.65 : 1 }}>
          <div ref={buttonHostRef} style={{ width: '100%', minHeight: 42, display: 'flex', justifyContent: 'center' }} />
          {!gsiReady && (
            <button type="button" className="btn btn-secondary" style={{ width: '100%' }} disabled>
              <GoogleLogoSvg /> Loading Google Sign-In...
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={handleUnconfiguredClick}
          disabled={checkingConfig}
        >
          <GoogleLogoSvg /> {checkingConfig ? 'Checking Google Sign-In...' : 'Continue with Google'}
        </button>
      )}
    </div>
  );
}
