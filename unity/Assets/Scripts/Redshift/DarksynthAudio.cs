// REDSHIFT // Procedural 6-Track Darksynth Workstation & Combat Foley Engine (zero external MP3/WAV files)
// Live SL-09 slow-mo low-pass filter sweep (16kHz -> 440Hz) + pitch drag + continuous rain bed
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    public class DarksynthAudio : MonoBehaviour
    {
        public static DarksynthAudio Instance { get; private set; }

        [Range(0f, 1f)] public float MusicVolume = 0.65f;
        [Range(0f, 1f)] public float SfxVolume = 0.80f;
        public bool Muted;
        public bool ManualSlowFilter;

        private AudioSource _musicSrc;
        private AudioSource _rainSrc;
        private AudioSource _sfxSrc;
        private AudioLowPassFilter _musicLp;
        private AudioLowPassFilter _rainLp;

        private readonly Dictionary<string, AudioClip> _tracks = new Dictionary<string, AudioClip>();
        private readonly Dictionary<string, AudioClip> _sfx = new Dictionary<string, AudioClip>();
        private string _currentTrackId = "rain";
        private float _slowFactor;
        private bool _targetSlow;
        private float _heartTimer;

        public string CurrentTrackId => _currentTrackId;

        public struct TrackMeta
        {
            public string id, title, subtitle;
            public int bpm;
            public TrackMeta(string id, string title, string sub, int bpm) { this.id = id; this.title = title; subtitle = sub; this.bpm = bpm; }
        }

        public static readonly TrackMeta[] TrackList = new[]
        {
            new TrackMeta("rain",      "RAIN & CHROME", "TITLE / APT 4B — AMBIENT NOIR",  84),
            new TrackMeta("nightline", "NIGHTLINE",     "TAPE 01 — NEON TRANSIT",        118),
            new TrackMeta("arcade",    "GLASS FEVER",   "TAPE 02 — GLASS ARCADE",        126),
            new TrackMeta("redward",   "RED WARD",      "TAPE 03 — COLD STORAGE / ROUX", 136),
            new TrackMeta("orchid",    "ORCHID STORM",  "TAPE 04 — CONSERVATORY ROOF",   124),
            new TrackMeta("zerohour",  "ZERO HOUR",     "TAPE 05 — DR. MERCER",          144)
        };

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);

            _musicSrc = gameObject.AddComponent<AudioSource>();
            _musicSrc.loop = true;
            _musicSrc.playOnAwake = false;
            _musicLp = gameObject.AddComponent<AudioLowPassFilter>();
            _musicLp.cutoffFrequency = 16000f;

            var rainGo = new GameObject("RainBed");
            rainGo.transform.SetParent(transform);
            _rainSrc = rainGo.AddComponent<AudioSource>();
            _rainSrc.loop = true;
            _rainSrc.playOnAwake = false;
            _rainLp = rainGo.AddComponent<AudioLowPassFilter>();
            _rainLp.cutoffFrequency = 1600f;

            var sfxGo = new GameObject("SfxOneShot");
            sfxGo.transform.SetParent(transform);
            _sfxSrc = sfxGo.AddComponent<AudioSource>();
            _sfxSrc.playOnAwake = false;

            BuildSfxBank();
            _rainSrc.clip = BuildRainClip();
            _rainSrc.Play();
            PlayTrack("rain");
        }

        public void SetSlowmo(bool active) => _targetSlow = active;

        public void SetRain(string mode)
        {
            float targetVol = mode == "heavy" ? 0.16f : mode == "light" ? 0.08f : mode == "indoor" ? 0.045f : 0f;
            float cut = mode == "indoor" ? 540f : mode == "heavy" ? 1900f : 1300f;
            _rainSrc.volume = Muted ? 0f : targetVol * SfxVolume;
            _rainLp.cutoffFrequency = cut;
        }

        public void ToggleMute()
        {
            Muted = !Muted;
            ApplyVolumes();
        }

        public void PlayTrack(string id)
        {
            _currentTrackId = id;
            if (!_tracks.TryGetValue(id, out AudioClip clip))
            {
                clip = SynthesizeTrack(id);
                _tracks[id] = clip;
            }
            if (_musicSrc.clip != clip)
            {
                _musicSrc.clip = clip;
                _musicSrc.Play();
            }
            else if (!_musicSrc.isPlaying)
            {
                _musicSrc.Play();
            }
            ApplyVolumes();
        }

        public void StopMusic() => _musicSrc.Stop();

        public void PlaySfx(string name, float pitchVariance = 0.08f)
        {
            if (Muted || !_sfx.TryGetValue(name, out AudioClip clip)) return;
            _sfxSrc.pitch = Mathf.Clamp((1f - _slowFactor * 0.25f) + Random.Range(-pitchVariance, pitchVariance), 0.55f, 1.35f);
            _sfxSrc.PlayOneShot(clip, SfxVolume * 0.85f);
        }

        public void PlayVoice(string speaker)
        {
            string key = speaker == "MINA" ? "voice_mina" : speaker == "ROUX" ? "voice_roux" : speaker == "MERCER" ? "voice_mercer" : "voice_kai";
            PlaySfx(key, 0.10f);
        }

        private void Update()
        {
            float target = (_targetSlow || ManualSlowFilter) ? 1f : 0f;
            _slowFactor = Mathf.Lerp(_slowFactor, target, Mathf.Clamp01(Time.unscaledDeltaTime * 11f));
            _musicLp.cutoffFrequency = Mathf.Lerp(16000f, 440f, _slowFactor);
            _musicLp.lowpassResonanceQ = Mathf.Lerp(1.0f, 3.2f, _slowFactor);
            _musicSrc.pitch = Mathf.Lerp(1.0f, 0.68f, _slowFactor);
            ApplyVolumes();

            if (_slowFactor > 0.4f && !Muted)
            {
                _heartTimer -= Time.unscaledDeltaTime;
                if (_heartTimer <= 0f)
                {
                    PlaySfx("heartbeat", 0.02f);
                    _heartTimer = 0.64f;
                }
            }
        }

        private void ApplyVolumes()
        {
            float m = Muted ? 0f : MusicVolume;
            _musicSrc.volume = m * (GameManager.Instance != null && GameManager.Instance.State == GameState.Paused ? 0.45f : 0.72f);
            if (Muted) _rainSrc.volume = 0f;
        }

        // ---------- REAL MULTI-LAYER DARKSYNTH GENERATOR ----------
        private AudioClip SynthesizeTrack(string id)
        {
            int sr = 22050; // Crisp, fast runtime synth (~1.5s for 8-bar loop)
            int bpm = 120;
            int[][] chords;
            int[] bass;
            int[] arp;
            bool ambient = false;

            switch (id)
            {
                case "rain":
                    bpm = 84; ambient = true;
                    chords = new[] { new[]{50,53,57,60}, new[]{46,50,53,57}, new[]{43,46,50,53}, new[]{45,49,52,55} };
                    bass = new[]{38,-1,-1,-1,-1,-1,38,-1,34,-1,-1,-1,-1,-1,33,-1};
                    arp  = new[]{69,-1,76,-1,77,-1,-1,-1,74,-1,69,-1,72,-1,-1,-1};
                    break;
                case "arcade":
                    bpm = 126;
                    chords = new[] { new[]{45,48,52,55}, new[]{41,45,48,52}, new[]{43,47,50,53}, new[]{40,44,47,50} };
                    bass = new[]{33,33,45,33,33,45,31,33,29,41,29,41,31,43,28,40};
                    arp  = new[]{69,72,76,79,76,72,69,76,65,69,72,76,67,71,74,71};
                    break;
                case "redward":
                    bpm = 136;
                    chords = new[] { new[]{38,41,45,50}, new[]{34,38,41,46}, new[]{36,40,43,48}, new[]{33,37,40,45} };
                    bass = new[]{26,26,38,26,26,26,38,29,22,34,22,24,36,24,21,33};
                    arp  = new[]{62,65,69,74,65,69,74,69,58,62,65,70,57,61,64,67};
                    break;
                case "orchid":
                    bpm = 124;
                    chords = new[] { new[]{48,51,55,58}, new[]{44,48,51,55}, new[]{51,55,58,62}, new[]{43,47,50,53} };
                    bass = new[]{36,-1,36,31,36,-1,39,31,32,-1,32,39,31,-1,31,35};
                    arp  = new[]{72,75,79,82,79,75,72,79,68,72,75,79,67,71,74,77};
                    break;
                case "zerohour":
                    bpm = 144;
                    chords = new[] { new[]{40,43,47,52}, new[]{36,40,43,47}, new[]{38,42,45,50}, new[]{35,39,42,47} };
                    bass = new[]{28,40,28,40,31,28,40,28,24,36,26,38,23,35,27,35};
                    arp  = new[]{64,67,71,76,71,67,78,76,60,64,67,72,59,63,66,71};
                    break;
                default: // nightline
                    bpm = 118;
                    chords = new[] { new[]{41,44,48,51}, new[]{37,41,44,48}, new[]{39,43,46,50}, new[]{36,40,43,46} };
                    bass = new[]{29,41,29,41,29,41,29,41,25,37,25,37,27,39,24,36};
                    arp  = new[]{65,68,72,68,65,68,75,72,61,65,68,65,63,67,70,72};
                    break;
            }

            int bars = 4;
            float stepSec = 60f / bpm / 4f;
            int totalSamples = Mathf.CeilToInt(bars * 16 * stepSec * sr);
            float[] buf = new float[totalSamples];
            System.Random rng = new System.Random(id.GetHashCode());

            float padPhase = 0f;
            for (int bar = 0; bar < bars; bar++)
            {
                int[] ch = chords[bar % chords.Length];
                int barStart = Mathf.RoundToInt(bar * 16 * stepSec * sr);
                int barLen = Mathf.RoundToInt(16 * stepSec * sr);

                // Warm detuned sawtooth pad per bar
                for (int i = 0; i < barLen && barStart + i < totalSamples; i++)
                {
                    float t = (float)i / sr;
                    float env = Mathf.Clamp01(t * 6f) * Mathf.Clamp01((barLen - i) / (sr * 0.08f));
                    float sum = 0f;
                    for (int n = 0; n < ch.Length; n++)
                    {
                        float f = MidiHz(ch[n]);
                        sum += Saw(t * f * 0.996f) + Saw(t * f * 1.004f);
                    }
                    buf[barStart + i] += sum * (ambient ? 0.025f : 0.018f) * env;
                }

                // 16-step groove: kick, snare, hats, bass, arp
                for (int s = 0; s < 16; s++)
                {
                    int idx0 = Mathf.RoundToInt((bar * 16 + s) * stepSec * sr);
                    int sLen = Mathf.RoundToInt(stepSec * sr);

                    bool kick = ambient ? (s == 0 || s == 8) : (s == 0 || s == 4 || s == 8 || s == 12 || (id == "zerohour" && (s == 3 || s == 14)));
                    if (kick) AddKick(buf, idx0, sr, ambient ? 0.24f : 0.42f);

                    bool snare = ambient ? s == 12 : (s == 4 || s == 12);
                    if (snare) AddSnare(buf, idx0, sr, rng, ambient ? 0.09f : 0.24f);

                    if (!ambient || s % 2 == 0)
                        AddHat(buf, idx0, sr, rng, s % 4 == 2 ? 0.06f : 0.03f);

                    int bm = bass[s];
                    if (bm > 0) AddBass(buf, idx0, sLen, sr, MidiHz(bm), ambient ? 0.16f : 0.28f);

                    int am = arp[s];
                    if (am > 0) AddArp(buf, idx0, Mathf.RoundToInt(sLen * 1.2f), sr, MidiHz(am), ambient ? 0.06f : 0.075f, id == "arcade");
                }
            }

            // Soft analog tape saturation + fade edges
            for (int i = 0; i < totalSamples; i++)
            {
                float v = (float)System.Math.Tanh(buf[i] * 1.35f) * 0.85f;
                buf[i] = v;
            }
            var clip = AudioClip.Create("RZ_" + id, totalSamples, 1, sr, false);
            clip.SetData(buf, 0);
            _ = padPhase;
            return clip;
        }

        private static float MidiHz(int m) => 440f * Mathf.Pow(2f, (m - 69f) / 12f);
        private static float Saw(float x) => 2f * (x - Mathf.Floor(x + 0.5f));

        private static void AddKick(float[] b, int start, int sr, float vol)
        {
            int len = sr / 5;
            float ph = 0f;
            for (int i = 0; i < len && start + i < b.Length; i++)
            {
                float t = (float)i / sr;
                float f = Mathf.Lerp(145f, 38f, Mathf.Pow(t * 7f, 0.55f));
                ph += f / sr;
                b[start + i] += Mathf.Sin(ph * Mathf.PI * 2f) * Mathf.Exp(-t * 14f) * vol;
            }
        }

        private static void AddSnare(float[] b, int start, int sr, System.Random rng, float vol)
        {
            int len = sr / 6;
            for (int i = 0; i < len && start + i < b.Length; i++)
            {
                float t = (float)i / sr;
                float n = (float)(rng.NextDouble() * 2.0 - 1.0);
                float tone = Mathf.Sin(t * 190f * Mathf.PI * 2f) * Mathf.Exp(-t * 28f) * 0.45f;
                b[start + i] += (n * 0.7f * Mathf.Exp(-t * 19f) + tone) * vol;
            }
        }

        private static void AddHat(float[] b, int start, int sr, System.Random rng, float vol)
        {
            int len = sr / 30;
            float prev = 0f;
            for (int i = 0; i < len && start + i < b.Length; i++)
            {
                float t = (float)i / sr;
                float n = (float)(rng.NextDouble() * 2.0 - 1.0);
                float hp = n - prev; prev = n;
                b[start + i] += hp * Mathf.Exp(-t * 70f) * vol;
            }
        }

        private static void AddBass(float[] b, int start, int len, int sr, float hz, float vol)
        {
            for (int i = 0; i < len && start + i < b.Length; i++)
            {
                float t = (float)i / sr;
                float env = Mathf.Clamp01(t * 160f) * Mathf.Exp(-t * 6f);
                b[start + i] += (Saw(t * hz) * 0.65f + Mathf.Sin(t * hz * 0.5f * Mathf.PI * 2f) * 0.55f) * env * vol;
            }
        }

        private static void AddArp(float[] b, int start, int len, int sr, float hz, float vol, bool square)
        {
            for (int i = 0; i < len && start + i < b.Length; i++)
            {
                float t = (float)i / sr;
                float env = Mathf.Clamp01(t * 200f) * Mathf.Exp(-t * 11f);
                float w = square ? Mathf.Sign(Mathf.Sin(t * hz * Mathf.PI * 2f)) * 0.55f : Saw(t * hz);
                b[start + i] += w * env * vol;
            }
        }

        private AudioClip BuildRainClip()
        {
            int sr = 22050, len = sr * 4;
            float[] buf = new float[len];
            System.Random rng = new System.Random(42);
            float lp = 0f;
            for (int i = 0; i < len; i++)
            {
                float n = (float)(rng.NextDouble() * 2.0 - 1.0);
                lp += (n - lp) * 0.25f;
                buf[i] = lp * 0.45f;
            }
            var c = AudioClip.Create("RZ_Rain", len, 1, sr, false);
            c.SetData(buf, 0);
            return c;
        }

        private void BuildSfxBank()
        {
            _sfx["slash"]    = MakeNoiseSweep("slash",    0.13f, 0.55f, 22f);
            _sfx["kill"]     = MakeImpact("kill",         0.16f, 165f, 38f, 0.72f);
            _sfx["deflect"]  = MakeChime("deflect",       0.32f, 1480f, 1120f, 0.52f);
            _sfx["clash"]    = MakeChime("clash",         0.24f, 1180f, 640f, 0.55f);
            _sfx["gun"]      = MakeImpact("gun",          0.14f, 220f, 45f, 0.58f);
            _sfx["shotgun"]  = MakeImpact("shotgun",      0.26f, 180f, 35f, 0.78f);
            _sfx["sniper"]   = MakeImpact("sniper",       0.30f, 340f, 42f, 0.85f);
            _sfx["glass"]    = MakeChime("glass",         0.18f, 3200f, 2100f, 0.36f);
            _sfx["door"]     = MakeImpact("door",         0.16f, 140f, 38f, 0.62f);
            _sfx["explosion"]= MakeImpact("explosion",    0.55f, 105f, 22f, 0.90f);
            _sfx["jump"]     = MakeTone("jump",           0.09f, 180f, 360f, 0.24f);
            _sfx["roll"]     = MakeNoiseSweep("roll",     0.16f, 0.28f, 12f);
            _sfx["pickup"]   = MakeTone("pickup",         0.09f, 880f, 1320f, 0.30f);
            _sfx["throw"]    = MakeTone("throw",          0.11f, 420f, 140f, 0.30f);
            _sfx["alert"]    = MakeTone("alert",          0.11f, 660f, 980f, 0.22f);
            _sfx["death"]    = MakeImpact("death",        0.38f, 180f, 28f, 0.82f);
            _sfx["rewind"]   = MakeTone("rewind",         0.38f, 280f, 1240f, 0.30f);
            _sfx["interrupt"]= MakeImpact("interrupt",    0.20f, 320f, 120f, 0.62f);
            _sfx["clear"]    = MakeTriad("clear");
            _sfx["heartbeat"]= MakeTone("heartbeat",      0.20f, 76f, 32f, 0.45f);
            _sfx["ui"]       = MakeTone("ui",             0.045f, 760f, 620f, 0.16f);
            _sfx["voice_kai"]    = MakeTone("vk", 0.045f, 195f, 185f, 0.14f);
            _sfx["voice_mercer"] = MakeTone("vm", 0.045f, 165f, 160f, 0.15f);
            _sfx["voice_mina"]   = MakeTone("vmi",0.045f, 495f, 515f, 0.12f);
            _sfx["voice_roux"]   = MakeTone("vr", 0.045f, 132f, 118f, 0.14f);
        }

        private static AudioClip MakeTone(string name, float dur, float f0, float f1, float vol)
        {
            int sr = 22050, len = Mathf.CeilToInt(dur * sr);
            float[] b = new float[len];
            float ph = 0f;
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / len;
                ph += Mathf.Lerp(f0, f1, t) / sr;
                float env = Mathf.Clamp01(t * 20f) * Mathf.Clamp01((1f - t) * 4f);
                b[i] = Mathf.Sin(ph * Mathf.PI * 2f) * env * vol;
            }
            var c = AudioClip.Create(name, len, 1, sr, false); c.SetData(b, 0); return c;
        }

        private static AudioClip MakeChime(string name, float dur, float f0, float f1, float vol)
        {
            int sr = 22050, len = Mathf.CeilToInt(dur * sr);
            float[] b = new float[len];
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / sr;
                float f = Mathf.Lerp(f0, f1, t / dur);
                float env = Mathf.Exp(-t * 9f);
                b[i] = (Mathf.Sin(t * f * Mathf.PI * 2f) + 0.5f * Mathf.Sin(t * f * 1.49f * Mathf.PI * 2f) + 0.25f * Mathf.Sin(t * f * 2.31f * Mathf.PI * 2f)) * env * vol * 0.55f;
            }
            var c = AudioClip.Create(name, len, 1, sr, false); c.SetData(b, 0); return c;
        }

        private static AudioClip MakeNoiseSweep(string name, float dur, float vol, float decay)
        {
            int sr = 22050, len = Mathf.CeilToInt(dur * sr);
            float[] b = new float[len];
            System.Random rng = new System.Random(name.GetHashCode());
            float prev = 0f;
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / sr;
                float n = (float)(rng.NextDouble() * 2.0 - 1.0);
                float env = Mathf.Clamp01(t * 40f) * Mathf.Exp(-t * decay);
                b[i] = (n * 0.65f + (n - prev) * 0.35f) * env * vol;
                prev = n;
            }
            var c = AudioClip.Create(name, len, 1, sr, false); c.SetData(b, 0); return c;
        }

        private static AudioClip MakeImpact(string name, float dur, float f0, float f1, float vol)
        {
            int sr = 22050, len = Mathf.CeilToInt(dur * sr);
            float[] b = new float[len];
            System.Random rng = new System.Random(name.GetHashCode());
            float ph = 0f;
            for (int i = 0; i < len; i++)
            {
                float t = (float)i / sr;
                ph += Mathf.Lerp(f0, f1, t / dur) / sr;
                float n = (float)(rng.NextDouble() * 2.0 - 1.0) * Mathf.Exp(-t * (10f / dur * 0.16f));
                float th = Mathf.Sin(ph * Mathf.PI * 2f) * Mathf.Exp(-t * (3.5f / dur));
                b[i] = Mathf.Clamp((n * 0.55f + th * 0.7f) * vol, -1f, 1f);
            }
            var c = AudioClip.Create(name, len, 1, sr, false); c.SetData(b, 0); return c;
        }

        private static AudioClip MakeTriad(string name)
        {
            float[] hz = { 440f, 554.37f, 659.25f, 880f };
            int sr = 22050, len = Mathf.CeilToInt(0.65f * sr);
            float[] b = new float[len];
            for (int n = 0; n < hz.Length; n++)
            {
                int start = Mathf.RoundToInt(n * 0.065f * sr);
                for (int i = 0; i < Mathf.RoundToInt(0.42f * sr) && start + i < len; i++)
                {
                    float t = (float)i / sr;
                    b[start + i] += Mathf.Sin(t * hz[n] * Mathf.PI * 2f) * Mathf.Exp(-t * 6f) * 0.25f;
                }
            }
            var c = AudioClip.Create(name, len, 1, sr, false); c.SetData(b, 0); return c;
        }
    }
}
