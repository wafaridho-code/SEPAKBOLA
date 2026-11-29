export interface CoachSpeakOptions {
  rate?: number;
  onLoading?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

class CoachVoiceService {
  private urlCache = new Map<string, string>();
  private prefetchPromises = new Map<string, Promise<string | null>>();
  private currentAudio: HTMLAudioElement | null = null;
  private abortController: AbortController | null = null;
  private playRequestId = 0;

  private async fetchAudioUrl(text: string, signal?: AbortSignal): Promise<string> {
    const clean = text.trim();
    const cached = this.urlCache.get(clean);
    if (cached) return cached;

    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean }),
      signal
    });

    if (!res.ok) {
      let msg = 'Gagal memuat suara penjelasan pelatih.';
      try {
        const body = (await res.json()) as { error?: string };
        if (body?.error) msg = body.error;
      } catch {
        // Keep fallback error text
      }
      throw new Error(msg);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    this.urlCache.set(clean, url);
    return url;
  }

  public prefetch(texts: string[]) {
    for (const raw of texts) {
      const clean = raw.trim();
      if (!clean || this.urlCache.has(clean) || this.prefetchPromises.has(clean)) {
        continue;
      }
      const p = this.fetchAudioUrl(clean)
        .then((u) => u)
        .catch(() => null)
        .finally(() => {
          this.prefetchPromises.delete(clean);
        });
      this.prefetchPromises.set(clean, p);
    }
  }

  public stop() {
    this.playRequestId += 1;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }

  public async speak(text: string, options: CoachSpeakOptions = {}) {
    const clean = text.trim();
    if (!clean) return;

    this.stop();
    const reqId = this.playRequestId;
    const controller = new AbortController();
    this.abortController = controller;

    options.onLoading?.();

    try {
      const pendingPrefetch = this.prefetchPromises.get(clean);
      const audioUrl =
        (pendingPrefetch ? await pendingPrefetch : null) ??
        (await this.fetchAudioUrl(clean, controller.signal));

      if (reqId !== this.playRequestId) return;

      const audio = new Audio(audioUrl);
      audio.playbackRate = options.rate ?? 1;
      this.currentAudio = audio;

      audio.onended = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        options.onEnd?.();
      };
      audio.onerror = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        options.onError?.('Audio penjelasan tidak dapat diputar di browser ini.');
      };

      options.onStart?.();
      await audio.play();
    } catch (err) {
      if (reqId !== this.playRequestId) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Gagal memutar suara penjelasan pelatih.';
      options.onError?.(msg);
    }
  }
}

export const coachVoice = new CoachVoiceService();
