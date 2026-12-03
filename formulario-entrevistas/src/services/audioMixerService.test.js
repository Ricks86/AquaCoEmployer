import { describe, test, expect, vi } from 'vitest';
import {
  iniciarCapturaAudio,
  detenerCapturaAudio,
  getStreamActivo,
} from './audioMixerService';

describe('audioMixerService', () => {
  test('iniciarCapturaAudio solo micrófono y detenerCapturaAudio', async () => {
    const stopTrack = vi.fn();
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
          getAudioTracks: () => [{ id: 'mic-1', stop: stopTrack }],
        }),
        getDisplayMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
          getAudioTracks: () => [{ id: 'tab-1', stop: stopTrack }],
          getVideoTracks: () => [{ stop: stopTrack }],
        }),
      },
    });

    const streamSoloMic = await iniciarCapturaAudio(false);
    expect(streamSoloMic).toBeTruthy();
    expect(getStreamActivo()).toBe(streamSoloMic);
    detenerCapturaAudio();
    expect(getStreamActivo()).toBeNull();
    expect(stopTrack).toHaveBeenCalled();
  });

  test('iniciarCapturaAudio mezclando micrófono + pestaña Meet', async () => {
    const closeCtx = vi.fn().mockResolvedValue(undefined);
    class MockAudioContext {
      createMediaStreamSource() {
        return { connect: vi.fn() };
      }
      createMediaStreamDestination() {
        return { stream: { getAudioTracks: () => [{ id: 'mixed' }], getTracks: () => [{ stop: vi.fn() }] } };
      }
      close = closeCtx;
    }
    globalThis.AudioContext = MockAudioContext;

    const mixed = await iniciarCapturaAudio(true);
    expect(mixed).toBeTruthy();
    detenerCapturaAudio();
    expect(closeCtx).toHaveBeenCalled();
  });
});
