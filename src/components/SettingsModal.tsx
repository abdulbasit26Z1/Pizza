import React, { useState } from 'react';
import {
  SteeringMode,
  GameSettings,
  GraphicsQuality,
  SpeedUnit,
  TrafficDensity,
  WeatherIntensity
} from '../types';
import { soundManager } from '../lib/audio';
import { ArrowLeft } from 'lucide-react';

interface SettingsModalProps {
  isMuted: boolean;
  steeringMode: SteeringMode;
  settings: GameSettings;
  onChangeSteeringMode: (mode: SteeringMode) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onResetProgress: () => void;
  onSecretUnlockCheats: () => void;
  onClose: () => void;
}

const STEERING_OPTIONS: { id: SteeringMode; label: string }[] = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'wheel', label: 'Wheel' },
  { id: 'slider', label: 'Slider' },
  { id: 'joystick', label: 'Joystick' },
  { id: 'gyro', label: 'Gyro' }
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  steeringMode,
  settings,
  onChangeSteeringMode,
  onUpdateSettings,
  onResetProgress,
  onClose
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const renderToggle = (label: string, checked: boolean, onToggle: () => void) => (
    <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 shadow-sm">
      <span className="text-xs font-bold text-slate-800">{label}</span>
      <button
        type="button"
        onClick={() => {
          soundManager.playClick();
          onToggle();
        }}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
          checked ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
        }`}
      >
        {checked ? 'On' : 'Off'}
      </button>
    </div>
  );

  const renderPresetButtons = (
    label: string,
    currentVal: number,
    presets: { label: string; val: number }[],
    onChange: (val: number) => void
  ) => (
    <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
        <span>{label}</span>
        <span className="text-sky-700 tabular-nums">{currentVal}%</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {presets.map((p) => (
          <button
            key={p.val}
            type="button"
            onClick={() => {
              soundManager.playClick();
              onChange(p.val);
            }}
            className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
              currentVal === p.val
                ? 'bg-sky-600 text-white border-sky-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-y-auto select-none">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-transparent shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 transition-all touch-manipulation"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
          Settings
        </h1>

        <div className="w-10" />
      </header>

      {/* Main Content - Single Screen, No Tabs, No Sliders */}
      <main className="w-full max-w-4xl mx-auto p-3 sm:p-5 flex flex-col gap-3 pb-12">
        {/* Controls Section */}
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">Steering Layout</span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {STEERING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onChangeSteeringMode(opt.id);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold text-center transition-all border ${
                  steeringMode === opt.id
                    ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
            {renderPresetButtons('Steering Sensitivity', Math.round(settings.steeringSensitivity * 100), [
              { label: '0.5x', val: 50 },
              { label: '1.0x', val: 100 },
              { label: '1.4x', val: 140 },
              { label: '1.8x', val: 180 }
            ], (val) => onUpdateSettings({ steeringSensitivity: val / 100 }))}
            <div className="flex flex-col gap-2 justify-center">
              {renderToggle('Invert Steering', settings.invertSteer, () => onUpdateSettings({ invertSteer: !settings.invertSteer }))}
              {renderToggle('Auto-Center Camera', settings.autoCenterCamera, () => onUpdateSettings({ autoCenterCamera: !settings.autoCenterCamera }))}
            </div>
          </div>
        </div>

        {/* Audio Section */}
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">Audio Volumes</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {renderPresetButtons('Master Volume', settings.masterVolume, [
              { label: '0%', val: 0 },
              { label: '50%', val: 50 },
              { label: '75%', val: 75 },
              { label: '100%', val: 100 }
            ], (val) => onUpdateSettings({ masterVolume: val }))}
            {renderPresetButtons('SFX Volume', settings.sfxVolume, [
              { label: '0%', val: 0 },
              { label: '50%', val: 50 },
              { label: '75%', val: 75 },
              { label: '100%', val: 100 }
            ], (val) => onUpdateSettings({ sfxVolume: val }))}
            {renderPresetButtons('Music Volume', settings.musicVolume, [
              { label: '0%', val: 0 },
              { label: '50%', val: 50 },
              { label: '75%', val: 75 },
              { label: '100%', val: 100 }
            ], (val) => onUpdateSettings({ musicVolume: val }))}
            {renderPresetButtons('Ambience Volume', settings.ambienceVolume, [
              { label: '0%', val: 0 },
              { label: '50%', val: 50 },
              { label: '75%', val: 75 },
              { label: '100%', val: 100 }
            ], (val) => onUpdateSettings({ ambienceVolume: val }))}
          </div>
        </div>

        {/* Graphics & Environment Section */}
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">Graphics &amp; Environment</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-slate-600">Graphics Quality</span>
              <div className="grid grid-cols-3 gap-1">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onUpdateSettings({ graphicsQuality: q });
                    }}
                    className={`py-1.5 rounded-lg text-xs font-extrabold capitalize border ${
                      settings.graphicsQuality === q
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-slate-600">Speed Unit</span>
              <div className="grid grid-cols-2 gap-1">
                {(['kmh', 'mph'] as SpeedUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onUpdateSettings({ speedUnit: u });
                    }}
                    className={`py-1.5 rounded-lg text-xs font-extrabold uppercase border ${
                      settings.speedUnit === u
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-slate-600">Traffic Density</span>
              <div className="grid grid-cols-3 gap-1">
                {(['low', 'normal', 'high'] as TrafficDensity[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onUpdateSettings({ trafficDensity: d });
                    }}
                    className={`py-1.5 rounded-lg text-xs font-extrabold capitalize border ${
                      settings.trafficDensity === d
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
            {renderToggle('Dynamic Shadows', settings.shadowsEnabled, () => onUpdateSettings({ shadowsEnabled: !settings.shadowsEnabled }))}
            {renderToggle('Show Live FPS', settings.showFps, () => onUpdateSettings({ showFps: !settings.showFps }))}
          </div>

          <div className="flex flex-col gap-1 mt-1">
            <span className="text-[11px] font-bold text-slate-600">Dynamic Weather</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
              {(
                [
                  ['clear', 'Clear'],
                  ['light', 'Light Rain'],
                  ['heavy', 'Heavy Rain'],
                  ['storm', 'Storm']
                ] as [WeatherIntensity, string][]
              ).map(([w, lbl]) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onUpdateSettings({ weatherIntensity: w });
                  }}
                  className={`py-1.5 rounded-lg text-xs font-extrabold border ${
                    settings.weatherIntensity === w
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reset Progress Section */}
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">Data &amp; Progress</span>
          {confirmingReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onResetProgress();
                  setConfirmingReset(false);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow"
              >
                Confirm Reset Save
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold transition-all"
            >
              Reset Game Progress
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
