import { useCallback } from 'react';
import * as Speech from 'expo-speech';
import { Alert } from 'react-native';

export type SoundCallback = {
  onStart?: () => void;
  onDone?: () => void;
  onError?: (error: string) => void;
};

export function usePhoneticSound() {
  // Speak letter with phonetic clarity - optimized for kids' learning
  const playPhonetic = useCallback((
    letter: string,
    word: string,
    exampleText: string,
    callbacks?: SoundCallback
  ) => {
    try {
      const phrase = `${letter}. ${word}. ${exampleText}.`;
      
      Speech.speak(phrase, {
        language: 'en-US',
        pitch: 0.9,      // Soft, lower pitch for human voice (not animal-like)
        rate: 0.9,       // Natural speech rate - clear but not robotic
        volume: 1.0,     // Maximum volume
        onStart: callbacks?.onStart,
        onDone: callbacks?.onDone,
        onError: (error) => {
          const errorMsg = `Speech error: ${error.message || 'Unknown error'}`;
          console.error(errorMsg);
          callbacks?.onError?.(errorMsg);
        },
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play sound';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, []);

  // Speak single word or phrase
  const playWord = useCallback((
    word: string,
    callbacks?: SoundCallback
  ) => {
    try {
      Speech.speak(word, {
        language: 'en-US',
        pitch: 0.9,      // Soft, human pitch
        rate: 0.9,       // Natural speech rate
        volume: 1.0,
        onStart: callbacks?.onStart,
        onDone: callbacks?.onDone,
        onError: (error) => {
          const errorMsg = `Speech error: ${error.message || 'Unknown error'}`;
          console.error(errorMsg);
          callbacks?.onError?.(errorMsg);
        },
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play sound';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, []);

  // Spell out letters one by one (interactive learning)
  const playLetterByLetter = useCallback((
    word: string,
    delay: number = 500,
    callbacks?: SoundCallback
  ) => {
    try {
      callbacks?.onStart?.();
      const letters = word.split('');
      let currentIndex = 0;

      const playNextLetter = () => {
        if (currentIndex >= letters.length) {
          callbacks?.onDone?.();
          return;
        }

        const letter = letters[currentIndex];
        currentIndex++;

        Speech.speak(letter, {
          language: 'en-US',
          pitch: 0.9,      // Soft, human pitch
          rate: 1.0,       // Natural pace for single letters
          volume: 1.0,
          onDone: () => {
            setTimeout(playNextLetter, delay);
          },
          onError: (error) => {
            const errorMsg = `Speech error: ${error.message || 'Unknown error'}`;
            console.error(errorMsg);
            callbacks?.onError?.(errorMsg);
          },
        });
      };

      playNextLetter();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to play sound';
      console.error(errorMsg);
      callbacks?.onError?.(errorMsg);
    }
  }, []);

  // Stop all speech
  const stopSound = useCallback(async () => {
    try {
      await Speech.stop();
    } catch (error) {
      console.error('Failed to stop sound:', error);
    }
  }, []);

  return { playPhonetic, playWord, playLetterByLetter, stopSound };
}
