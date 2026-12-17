export function voiceRuntimeSupport() {
  const recognition = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const synthesis = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  return { recognition, synthesis, secureContext: Boolean(window.isSecureContext) };
}

export function canRequestMicrophone() {
  return Boolean(window.isSecureContext && (navigator.mediaDevices?.getUserMedia || window.SpeechRecognition || window.webkitSpeechRecognition));
}
