import { useState } from 'react';
import { sharedSynth } from '../audio/pianoSynth';
import { formatMidiNote, isBlackKey, type NotationMode } from '../music/notes';

interface MiniPianoProps {
  startMidi: number;
  endMidi: number;
  activeMidi: number | null;
  notation: NotationMode;
  onSelectNote?: (midi: number) => void;
}

export function MiniPiano({
  startMidi,
  endMidi,
  activeMidi,
  notation,
  onSelectNote,
}: MiniPianoProps) {
  const [playedMidi, setPlayedMidi] = useState<number | null>(null);

  const safeStart = Math.max(36, Math.min(startMidi, endMidi - 12));
  const safeEnd = Math.min(84, Math.max(endMidi, safeStart + 14));

  const whiteKeys: number[] = [];
  const blackKeys: Array<{ midi: number; leftPercent: number }> = [];

  for (let m = safeStart; m <= safeEnd; m++) {
    if (!isBlackKey(m)) {
      whiteKeys.push(m);
    }
  }

  let whiteIdx = 0;
  for (let m = safeStart; m <= safeEnd; m++) {
    if (!isBlackKey(m)) {
      whiteIdx++;
    } else if (whiteIdx > 0 && whiteIdx < whiteKeys.length) {
      blackKeys.push({
        midi: m,
        leftPercent: (whiteIdx / whiteKeys.length) * 100,
      });
    }
  }

  const handlePlay = (midi: number) => {
    sharedSynth.playNoteNow(midi, 1.0, 0.28);
    setPlayedMidi(midi);
    onSelectNote?.(midi);
    window.setTimeout(() => {
      setPlayedMidi((prev) => (prev === midi ? null : prev));
    }, 380);
  };

  const compactLabel = (midi: number) => {
    if (notation === 'both') {
      return formatMidiNote(midi, 'latin', true);
    }
    return formatMidiNote(midi, notation, true);
  };

  return (
    <div className="mini-piano" role="group" aria-label="Teclado de referencia interactivo">
      <div className="piano-keys-track">
        {whiteKeys.map((midi) => {
          const isSung = activeMidi === midi;
          const isPlayed = playedMidi === midi;
          return (
            <button
              key={midi}
              type="button"
              className={`piano-key-white${isSung ? ' active-sung' : ''}${isPlayed ? ' active-played' : ''}`}
              onClick={() => handlePlay(midi)}
              title={`Escuchar ${formatMidiNote(midi, notation)}`}
            >
              <span>{compactLabel(midi)}</span>
            </button>
          );
        })}

        {blackKeys.map(({ midi, leftPercent }) => {
          const isSung = activeMidi === midi;
          const isPlayed = playedMidi === midi;
          return (
            <button
              key={midi}
              type="button"
              className={`piano-key-black${isSung ? ' active-sung' : ''}${isPlayed ? ' active-played' : ''}`}
              style={{ left: `${leftPercent}%` }}
              onClick={() => handlePlay(midi)}
              title={`Escuchar ${formatMidiNote(midi, notation)}`}
            />
          );
        })}
      </div>
    </div>
  );
}
