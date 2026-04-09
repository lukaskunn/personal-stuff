"use client";

import Slider from "@/components/controls/Slider";
import ColorInput from "@/components/controls/ColorInput";

export type FlagProps = {
  waveSpeed: number;
  waveAmplitude: number;
  waveFrequency: number;
  color: string;
};

type FlagControlsProps = FlagProps & {
  onChange: (patch: Partial<FlagProps>) => void;
};

export default function FlagControls({ waveSpeed, waveAmplitude, waveFrequency, color, onChange }: FlagControlsProps) {
  return (
    <>
      <Slider label="Wave Speed" value={waveSpeed} min={0} max={5} step={0.1} onChange={(v) => onChange({ waveSpeed: v })} />
      <Slider label="Wave Amplitude" value={waveAmplitude} min={0} max={2} step={0.05} onChange={(v) => onChange({ waveAmplitude: v })} />
      <Slider label="Wave Frequency" value={waveFrequency} min={0} max={10} step={0.1} onChange={(v) => onChange({ waveFrequency: v })} />
      <ColorInput label="Flag Color" value={color} onChange={(v) => onChange({ color: v })} />
    </>
  );
}
