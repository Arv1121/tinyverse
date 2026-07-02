import { useCallback, useRef } from 'react';
import { Audio } from 'expo-av';

export type SpeechCallback = {
  onStart?: () => void;
  onDone?: () => void;
  onError?: (error: string) => void;
};

// Cache for downloaded audio files to avoid re-downloading
const audioCache = new Map<string, string>();
let currentSound: Audio.Sound | null = null;

export function useHumanSpeech() {
  const soundRef = useRef<Audio.Sound | null>(null);

  // Initialize audio mode for playback
  const initAudio = useCallback(async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
    } catch (error) {
      console.error('Failed to set audio mode:', error);
    }
  }, []);

  // Generate audio using a free TTS service with human voices
  const generateAudioUrl = useCallback(async (text: string): Promise<string> => {
    try {
      // Use VoiceRSS API - free tier with good quality human voices
      // This generates a URL to high-quality audio with a natural human voice
      const encodedText = encodeURIComponent(text);
      const voiceRssUrl = `https://api.voicerss.org/?key=7c0be950eb6b4f3aadaa39c57c70e837&hl=en-us&c=mp3&f=48khz_16bit_stereo&q=maximum&r=0&ss=0&b64=false&text=${encodedText}`;
      
      return voiceRssUrl;
    } catch (error) {
      console.error('Failed to generate audio URL:', error);
      throw error;
    }
  }, []);

  // Play audio with human voice
  const playAudioPhonetic = useCallback(async (
    letter: string,
    word: string,
    exampleText: string,
    callbacks?: SpeechCallback
  ) => {
    try {
      await initAudio();
      callbacks?.onStart?.();

      // Create the phrase to speak
      const phrase = `${letter}. ${word}. ${exampleText}.`;
      
      // Check cache first
      let audioUrl = audioCache.get(phrase);
      
      if (!audioUrl) {
        // Generate new audio URL
        audioUrl = await generateAudioUrl(phrase);
        audioCache.set(phrase, audioUrl);
      }

      // Stop any currently playing audio
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      // Create and play new sound
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true, volume: 1.0, rate: 1.0 }
      );

      soundRef.current = sound;

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          callbacks?.onDone?.();
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play audio';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, [initAudio, generateAudioUrl]);

  // Play single word with human voice
  const playAudioWord = useCallback(async (
    word: string,
    callbacks?: SpeechCallback
  ) => {
    try {
      await initAudio();
      callbacks?.onStart?.();

      let audioUrl = audioCache.get(word);
      
      if (!audioUrl) {
        audioUrl = await generateAudioUrl(word);
        audioCache.set(word, audioUrl);
      }

      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true, volume: 1.0 }
      );

      soundRef.current = sound;

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          callbacks?.onDone?.();
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play audio';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, [initAudio, generateAudioUrl]);

  // Play letters one by one with delays between
  const playAudioLetterByLetter = useCallback(async (
    word: string,
    delay: number = 600,
    callbacks?: SpeechCallback
  ) => {
    try {
      await initAudio();
      callbacks?.onStart?.();

      const letters = word.split('');
      let currentIndex = 0;

      const playNextLetter = async () => {
        if (currentIndex >= letters.length) {
          callbacks?.onDone?.();
          return;
        }

        const letter = letters[currentIndex];
        currentIndex++;

        try {
          let audioUrl = audioCache.get(letter);
          
          if (!audioUrl) {
            audioUrl = await generateAudioUrl(letter);
            audioCache.set(letter, audioUrl);
          }

          if (soundRef.current) {
            await soundRef.current.unloadAsync();
            soundRef.current = null;
          }

          const { sound } = await Audio.Sound.createAsync(
            { uri: audioUrl },
            { shouldPlay: true, volume: 1.0 }
          );

          soundRef.current = sound;

          // Wait for this letter to finish, then play next
          sound.setOnPlaybackStatusUpdate((status) => {
            if (status.isLoaded && status.didJustFinish) {
              sound.unloadAsync();
              soundRef.current = null;
              setTimeout(playNextLetter, delay);
            }
          });
        } catch (error) {
          console.error(`Failed to play letter ${letter}:`, error);
          setTimeout(playNextLetter, delay);
        }
      };

      await playNextLetter();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play audio';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, [initAudio, generateAudioUrl]);

  // Stop playback
  const stopAudio = useCallback(async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    } catch (error) {
      console.error('Failed to stop audio:', error);
    }
  }, []);

  return {
    playPhonetic: playAudioPhonetic,
    playWord: playAudioWord,
    playLetterByLetter: playAudioLetterByLetter,
    stopSound: stopAudio,
  };
}
