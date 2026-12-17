export function explainARSupport({ xr = globalThis.navigator?.xr, secureContext = globalThis.isSecureContext } = {}) {
  if (!secureContext) return { supported: false, code: 'insecure-context', message: 'AR exige HTTPS ou localhost.' };
  if (!xr || typeof xr.isSessionSupported !== 'function') return { supported: false, code: 'webxr-unavailable', message: 'Este navegador não oferece WebXR AR. O laboratório 3D continua disponível.' };
  return { supported: null, code: 'checking', message: 'Verificando suporte de sessão AR neste navegador e aparelho…' };
}

export async function detectARSupport(options = {}) {
  const { xr = globalThis.navigator?.xr, secureContext = globalThis.isSecureContext } = options;
  const base = explainARSupport({ xr, secureContext });
  if (base.supported === false) return base;
  try {
    const supported = await xr.isSessionSupported('immersive-ar');
    return supported
      ? { supported: true, code: 'immersive-ar-available', message: 'Este navegador informa suporte a WebXR AR. A câmera e a detecção de superfície ainda dependem do teste no aparelho.' }
      : { supported: false, code: 'immersive-ar-unsupported', message: 'Este aparelho/navegador não oferece sessão WebXR AR. Use o visualizador alternativo se disponível ou o laboratório 3D.' };
  } catch {
    return { supported: false, code: 'capability-check-failed', message: 'Não foi possível verificar WebXR AR. O laboratório 3D permanece disponível.' };
  }
}

export function createARSessionInit(domOverlayRoot) {
  return {
    requiredFeatures: ['hit-test'],
    optionalFeatures: ['local-floor', 'anchors', 'dom-overlay', 'light-estimation'],
    ...(domOverlayRoot ? { domOverlay: { root: domOverlayRoot } } : {}),
  };
}

export async function requestARSession({ xr = globalThis.navigator?.xr, domOverlayRoot } = {}) {
  if (!xr?.requestSession) throw Object.assign(new Error('WebXR indisponível neste navegador.'), { code: 'webxr-unavailable' });
  return xr.requestSession('immersive-ar', createARSessionInit(domOverlayRoot));
}

export function arErrorMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'A sessão AR ou o acesso à câmera foi recusado. Autorize no navegador e tente novamente.';
  if (error?.name === 'NotSupportedError' || error?.name === 'TypeError') return 'Este navegador/aparelho não oferece os recursos AR necessários, incluindo hit-test real.';
  if (error?.name === 'InvalidStateError') return 'Já existe outra sessão imersiva ativa. Encerre-a e tente novamente.';
  if (error?.name === 'NotReadableError' || error?.name === 'OperationError') return 'O aparelho não conseguiu iniciar ou manter a sessão AR. A câmera pode estar ocupada.';
  return 'Não foi possível iniciar a sessão AR. Verifique HTTPS/localhost, permissão de câmera e compatibilidade do aparelho.';
}
