'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PROCTORING_CONFIG } from '@/config/proctoring';

export type ProctoringViolation =
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'FULLSCREEN_EXIT'
  | 'COPY_ATTEMPT'
  | 'PASTE_ATTEMPT';

export function useBrowserProctoring(active: boolean) {
  const [violations, setViolations] = useState(0);
  const [lastViolation, setLastViolation] =
    useState<ProctoringViolation | null>(null);

  const startedRef = useRef(false);

  const reportViolation = useCallback(
    (type: ProctoringViolation) => {
      if (!active || !PROCTORING_CONFIG.enabled) return;

      console.warn('[KrossCheck Proctoring]', type);

      setViolations((current) => current + 1);
      setLastViolation(type);
    },
    [active]
  );

  const enterFullscreen = useCallback(async () => {
    if (!PROCTORING_CONFIG.enabled) return true;

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }

      startedRef.current = true;

      return true;
    } catch (error) {
      console.error('Unable to enter fullscreen:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    if (!active || !PROCTORING_CONFIG.enabled) return;

    const handleVisibilityChange = () => {
      if (
        document.hidden &&
        PROCTORING_CONFIG.detectTabSwitch
      ) {
        reportViolation('TAB_SWITCH');
      }
    };

    const handleBlur = () => {
      if (PROCTORING_CONFIG.detectWindowBlur) {
        reportViolation('WINDOW_BLUR');
      }
    };

    const handleFullscreenChange = () => {
      if (
        startedRef.current &&
        PROCTORING_CONFIG.fullscreen &&
        !document.fullscreenElement
      ) {
        reportViolation('FULLSCREEN_EXIT');
      }
    };

    const handleCopy = (event: ClipboardEvent) => {
      if (!PROCTORING_CONFIG.blockCopy) return;

      event.preventDefault();
      reportViolation('COPY_ATTEMPT');
    };

    const handlePaste = (event: ClipboardEvent) => {
      if (!PROCTORING_CONFIG.blockPaste) return;

      event.preventDefault();
      reportViolation('PASTE_ATTEMPT');
    };

    const handleContextMenu = (event: MouseEvent) => {
      if (PROCTORING_CONFIG.blockRightClick) {
        event.preventDefault();
      }
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    window.addEventListener('blur', handleBlur);

    document.addEventListener(
      'fullscreenchange',
      handleFullscreenChange
    );

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener(
      'contextmenu',
      handleContextMenu
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener('blur', handleBlur);

      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange
      );

      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener(
        'contextmenu',
        handleContextMenu
      );
    };
  }, [active, reportViolation]);

  return {
    enabled: PROCTORING_CONFIG.enabled,
    violations,
    lastViolation,
    enterFullscreen,
  };
}