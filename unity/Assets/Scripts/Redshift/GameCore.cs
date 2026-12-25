// REDSHIFT // Core Input Wrapper, Unscaled Tween Utility, State Machine, Room Builder & Post-FX Controller
using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Redshift
{
    public enum GameState { Title, Playing, Dialogue, Paused, Summary, Ending }

    // Supports BOTH New Input System and Legacy Input Manager cleanly with zero setup crashes!
    public static class RedshiftInput
    {
        public static float MoveX
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = UnityEngine.InputSystem.Keyboard.current;
                if (kb == null) return 0f;
                return (kb.dKey.isPressed || kb.rightArrowKey.isPressed ? 1f : 0f)
                     - (kb.aKey.isPressed || kb.leftArrowKey.isPressed ? 1f : 0f);
#else
                return (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? 1f : 0f)
                     - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? 1f : 0f);
#endif
            }
        }

        public static bool JumpDown => KeyDown("space", KeyCode.Space) || KeyDown("w", KeyCode.W) || KeyDown("up", KeyCode.UpArrow);
        public static bool JumpHeld => KeyHeld("space", KeyCode.Space) || KeyHeld("w", KeyCode.W) || KeyHeld("up", KeyCode.UpArrow);
        public static bool RollDown => KeyDown("s", KeyCode.S) || KeyDown("down", KeyCode.DownArrow) || KeyDown("lctrl", KeyCode.LeftControl);
        public static bool DropHeld => KeyHeld("s", KeyCode.S) || KeyHeld("down", KeyCode.DownArrow);
        public static bool SlowmoHeld => KeyHeld("lshift", KeyCode.LeftShift) || KeyHeld("rshift", KeyCode.RightShift) || KeyHeld("q", KeyCode.Q) || MouseRightHeld;
        public static bool SlashDown => MouseLeftDown || KeyDown("j", KeyCode.J) || KeyDown("x", KeyCode.X);
        public static bool ThrowDown => KeyDown("f", KeyCode.F) || KeyDown("k", KeyCode.K) || KeyDown("e", KeyCode.E);
        public static bool InteractDown => KeyDown("e", KeyCode.E) || KeyDown("enter", KeyCode.Return);
        public static bool RetryDown => KeyDown("r", KeyCode.R);
        public static bool PauseDown => KeyDown("esc", KeyCode.Escape);
        public static bool MuteDown => KeyDown("m", KeyCode.M);
        public static bool AdvanceDown => KeyDown("space", KeyCode.Space) || KeyDown("enter", KeyCode.Return);
        public static bool Choice1Down => KeyDown("1", KeyCode.Alpha1);
        public static bool Choice2Down => KeyDown("2", KeyCode.Alpha2);

        public static bool MouseLeftDown
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = UnityEngine.InputSystem.Mouse.current;
                return m != null && m.leftButton.wasPressedThisFrame;
#else
                return Input.GetMouseButtonDown(0);
#endif
            }
        }

        public static bool MouseRightHeld
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = UnityEngine.InputSystem.Mouse.current;
                return m != null && m.rightButton.isPressed;
#else
                return Input.GetMouseButton(1);
#endif
            }
        }

        public static Vector2 MouseWorld(Camera cam)
        {
            Vector3 sp;
#if ENABLE_INPUT_SYSTEM
            var m = UnityEngine.InputSystem.Mouse.current;
            sp = m != null ? (Vector3)m.position.ReadValue() : new Vector3(Screen.width * 0.6f, Screen.height * 0.5f, 0f);
#else
            sp = Input.mousePosition;
#endif
            sp.z = Mathf.Abs(cam.transform.position.z);
            return cam.ScreenToWorldPoint(sp);
        }

        private static bool KeyDown(string id, KeyCode legacy)
        {
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb == null) return false;
            switch (id)
            {
                case "space": return kb.spaceKey.wasPressedThisFrame;
                case "w": return kb.wKey.wasPressedThisFrame;
                case "s": return kb.sKey.wasPressedThisFrame;
                case "up": return kb.upArrowKey.wasPressedThisFrame;
                case "down": return kb.downArrowKey.wasPressedThisFrame;
                case "lctrl": return kb.leftCtrlKey.wasPressedThisFrame;
                case "j": return kb.jKey.wasPressedThisFrame;
                case "x": return kb.xKey.wasPressedThisFrame;
                case "f": return kb.fKey.wasPressedThisFrame;
                case "k": return kb.kKey.wasPressedThisFrame;
                case "e": return kb.eKey.wasPressedThisFrame;
                case "r": return kb.rKey.wasPressedThisFrame;
                case "m": return kb.mKey.wasPressedThisFrame;
                case "esc": return kb.escapeKey.wasPressedThisFrame;
                case "enter": return kb.enterKey.wasPressedThisFrame;
                case "1": return kb.digit1Key.wasPressedThisFrame;
                case "2": return kb.digit2Key.wasPressedThisFrame;
                default: return false;
            }
#else
            return Input.GetKeyDown(legacy);
#endif
        }

        private static bool KeyHeld(string id, KeyCode legacy)
        {
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb == null) return false;
            switch (id)
            {
                case "space": return kb.spaceKey.isPressed;
                case "w": return kb.wKey.isPressed;
                case "s": return kb.sKey.isPressed;
                case "up": return kb.upArrowKey.isPressed;
                case "down": return kb.downArrowKey.isPressed;
                case "lshift": return kb.leftShiftKey.isPressed;
                case "rshift": return kb.rightShiftKey.isPressed;
                case "q": return kb.qKey.isPressed;
                default: return false;
            }
#else
            return Input.GetKey(legacy);
#endif
        }
    }

    public static class Ease
    {
        public static float OutCubic(float t) => 1f - Mathf.Pow(1f - Mathf.Clamp01(t), 3f);
        public static float OutBack(float t) { const float c1 = 1.70158f; float c3 = c1 + 1f; float u = Mathf.Clamp01(t) - 1f; return 1f + c3 * u * u * u + c1 * u * u; }
        public static IEnumerator Tween(float duration, Action<float> apply, Func<float, float> ease, bool unscaled = true)
        {
            for (float t = 0f; t < 1f; t += (unscaled ? Time.unscaledDeltaTime : Time.deltaTime) / Mathf.Max(0.001f, duration))
            {
                apply(ease(t));
                yield return null;
            }
            apply(1f);
        }
    }

    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        public GameState State { get; private set; } = GameState.Title;
        public string CurrentFlowId { get; private set; } = "prologue_dlg";
        public LevelData CurrentLevel { get; private set; }
        public PlayerController2D Player { get; private set; }
        public Camera MainCam { get; private set; }
        public Transform WorldRoot { get; private set; }

        public readonly List<SolidBlock> Solids = new List<SolidBlock>();
        public readonly List<DoorProp> Doors = new List<DoorProp>();
        public readonly List<GlassPane> GlassPanes = new List<GlassPane>();
        public readonly List<LaserTripwire> Lasers = new List<LaserTripwire>();
        public readonly List<ExplosiveBarrel> Barrels = new List<ExplosiveBarrel>();
        public readonly List<ThrowableItem> Props = new List<ThrowableItem>();
        public readonly List<EnemyAI2D> Enemies = new List<EnemyAI2D>();
        public readonly List<Bullet2D> Bullets = new List<Bullet2D>();
        public readonly List<PendulumLamp> Lamps = new List<PendulumLamp>();
        public readonly List<CrateProp2D> Crates = new List<CrateProp2D>();
        public readonly List<VerletCable2D> Cables = new List<VerletCable2D>();
        public readonly ReplayVHS2D Replay = new ReplayVHS2D();

        // Run & SL-09 state
        public float Chrono = 100f;
        public bool SlowmoActive;
        public float RunTime;
        public int Deaths, Deflects, StyleHits, ComboCount;
        public float ComboTimer;
        public bool RoomCleared;
        public string EndingKind;
        public bool Rewinding;
        public bool Replaying;

        // Post-FX refs
        private Vignette _vignette;
        private ChromaticAberration _chrom;
        private ColorAdjustments _colorAdj;
        private float _hitstop;
        private float _shake;
        private float _camZoom = 4.5f;
        private float _camZoomTarget = 4.5f;
        private Vector3 _camBasePos;
        private Vector3 _camOffset;
        private float _rewindTimer;
        private string _rewindMsg;
        private ParticleSystem _rainPs;
        private SpriteRenderer _exitGlow;
        private readonly List<string> _replayBuf = new List<string>();
        private float _replayClock;
        private float _replayPlayback;

        // Dialogue runtime
        public Dictionary<string, DialogueNode> ActiveScript { get; private set; }
        public DialogueNode ActiveNode { get; private set; }
        public string ActiveDialogueText { get; private set; } = "";
        public float DialogueElapsed { get; private set; }
        public bool InterruptOpen { get; private set; }
        public float InterruptLeft { get; private set; }
        private Action _onDialogueDone;

        // Auto-bootstrap when running straight in Play Mode
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void EnsureBoot()
        {
            if (FindAnyObjectByType<GameManager>() != null) return;
            var go = new GameObject("REDSHIFT_GameManager");
            go.AddComponent<GameManager>();
        }

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            Application.runInBackground = true;
            Time.fixedDeltaTime = 1f / 60f;

            if (DarksynthAudio.Instance == null)
                new GameObject("REDSHIFT_Audio").AddComponent<DarksynthAudio>();

            SetupCameraAndVolume();
            if (FindAnyObjectByType<GameUI>() == null)
                new GameObject("REDSHIFT_UI").AddComponent<GameUI>();

            BuildTitleBackdrop();
            SetState(GameState.Title);
        }

        private void SetupCameraAndVolume()
        {
            MainCam = Camera.main;
            if (MainCam == null)
            {
                var cg = new GameObject("Main Camera");
                cg.tag = "MainCamera";
                MainCam = cg.AddComponent<Camera>();
                cg.AddComponent<AudioListener>();
            }
            MainCam.orthographic = true;
            MainCam.orthographicSize = 4.5f;
            MainCam.backgroundColor = Palette.Abyss;
            _camBasePos = new Vector3(8f, 4.5f, -10f);
            MainCam.transform.position = _camBasePos;

            var uac = MainCam.GetComponent<UniversalAdditionalCameraData>();
            if (uac == null) uac = MainCam.gameObject.AddComponent<UniversalAdditionalCameraData>();
            uac.renderPostProcessing = true;

            var vol = FindAnyObjectByType<Volume>();
            if (vol == null)
            {
                var vg = new GameObject("GlobalVolume");
                vol = vg.AddComponent<Volume>();
                vol.isGlobal = true;
            }
            if (vol.sharedProfile == null)
            {
                var prof = ScriptableObject.CreateInstance<VolumeProfile>();
                var bloom = prof.Add<Bloom>(true);
                bloom.threshold.value = 0.85f;
                bloom.intensity.value = 0.72f;
                var tone = prof.Add<Tonemapping>(true);
                tone.mode.value = TonemappingMode.ACES;
                _vignette = prof.Add<Vignette>(true);
                _vignette.intensity.value = 0.28f;
                _vignette.color.value = Palette.Abyss;
                _chrom = prof.Add<ChromaticAberration>(true);
                _chrom.intensity.value = 0.04f;
                _colorAdj = prof.Add<ColorAdjustments>(true);
                _colorAdj.contrast.value = 10f;
                vol.sharedProfile = prof;
            }
            else
            {
                vol.sharedProfile.TryGet(out _vignette);
                vol.sharedProfile.TryGet(out _chrom);
                vol.sharedProfile.TryGet(out _colorAdj);
            }
        }

        public void SetState(GameState s)
        {
            State = s;
            if (s == GameState.Paused) Time.timeScale = 0f;
            else if (s != GameState.Playing) Time.timeScale = 1f;
            if (s != GameState.Playing && DarksynthAudio.Instance != null) DarksynthAudio.Instance.SetSlowmo(false);
            GameUI.Instance?.OnStateChanged(s);
        }

        public void StartCampaign() => LaunchFlow("prologue_dlg");
        public void ContinueCampaign() => LaunchFlow(PlayerPrefs.GetString("rz_last", "prologue_dlg"));

        public void LaunchFlow(string flowId)
        {
            if (!StoryData.Flow.TryGetValue(flowId, out FlowEntry f)) { GoTitle(); return; }
            CurrentFlowId = flowId;
            PlayerPrefs.SetString("rz_last", flowId);
            PlayerPrefs.Save();

            DarksynthAudio.Instance?.SetRain(f.rain);
            if (!string.IsNullOrEmpty(f.track)) DarksynthAudio.Instance?.PlayTrack(f.track);

            if (f.kind == "dialogue")
            {
                StartDialogue(f.target, () => AdvanceFlow(flowId));
            }
            else
            {
                LoadLevel(LevelDefinitions.Get(f.target), true);
                SetState(GameState.Playing);
            }
        }

        public void AdvanceFlow(string flowId)
        {
            if (StoryData.Flow.TryGetValue(flowId, out FlowEntry f) && !string.IsNullOrEmpty(f.next))
                LaunchFlow(f.next);
            else GoTitle();
        }

        public void GoTitle()
        {
            SlowmoActive = false; Rewinding = false; Replaying = false;
            BuildTitleBackdrop();
            DarksynthAudio.Instance?.SetRain("heavy");
            DarksynthAudio.Instance?.PlayTrack("rain");
            SetState(GameState.Title);
        }

        public void RestartRoom()
        {
            if (CurrentLevel != null) LoadLevel(CurrentLevel, false);
            SetState(GameState.Playing);
        }

        public void Hitstop(float realSeconds) => _hitstop = Mathf.Max(_hitstop, realSeconds);
        public void AddShake(float amount) => _shake = Mathf.Max(_shake, amount);
        public void ZoomPunch(float orthoDelta = 0.25f) => _camZoomTarget = Mathf.Min(_camZoomTarget, 4.5f - orthoDelta);

        public void DisturbLamps(Vector2 pos, float impulse, float radius = 3.5f)
        {
            foreach (var l in Lamps)
                if (l != null && Vector2.Distance(pos, l.transform.position) < radius)
                    l.Impulse(impulse);
            foreach (var cb in Cables)
                if (cb != null) cb.Whip(pos, impulse, radius);
        }

        public void SpawnSlashLine(Vector2 pos, float degAngle, Color col)
        {
            var go = MakeRect("SlashLine", pos.x - 3f, pos.y - 0.03f, 6f, 0.06f, col, 15);
            go.transform.rotation = Quaternion.Euler(0, 0, degAngle);
            go.AddComponent<FlashFX>().Life = 0.16f;
        }

        public void SpawnRing(Vector2 pos, Color col, float expand = 5.5f)
        {
            var go = MakeRect("Ring", pos.x - 0.2f, pos.y - 0.2f, 0.4f, 0.4f, col, 13, RuntimeSprites.SoftGlow);
            var fx = go.AddComponent<FlashFX>(); fx.Life = 0.28f; fx.Expand = expand;
        }

        public void SpawnCorpse(Vector2 pos, Vector2 dir, string type)
        {
            Color body = type == "boss_mercer" ? Palette.ClinicIvory : type == "assassin" ? Palette.BloodDark : Palette.SlateWall;
            var root = new GameObject("Corpse_" + type);
            root.transform.SetParent(WorldRoot);
            root.transform.position = pos;
            var b = MakeRect("Torso", 0, 0, 0.62f, 0.28f, body, 3);
            b.transform.SetParent(root.transform, false); b.transform.localPosition = Vector3.zero;
            var h = MakeRect("Head", 0, 0, 0.24f, 0.24f, type == "boss_roux" ? Palette.PaperWhite : Palette.Hex("#DCBAA3"), 4, RuntimeSprites.Circle);
            h.transform.SetParent(root.transform, false); h.transform.localPosition = new Vector3(0.42f, 0f, 0f);
            var w = MakeRect("Wound", 0, 0, 0.08f, 0.30f, Palette.BloodCrimson, 5);
            w.transform.SetParent(root.transform, false); w.transform.localPosition = new Vector3(0.08f, 0f, 0f);
            var db = root.AddComponent<PhysicsDebris2D>();
            db.Init(dir.normalized * UnityEngine.Random.Range(5.5f, 9f) + Vector2.up * UnityEngine.Random.Range(3f, 5.5f),
                (dir.x >= 0 ? -1f : 1f) * UnityEngine.Random.Range(420f, 820f), 0.14f, this, true, false, -1f);
        }

        public void SpawnFlyingDoor(Vector2 pos, float dir)
        {
            var go = MakeRect("FlyingDoor", pos.x - 0.1f, pos.y - 0.55f, 0.22f, 1.1f, Palette.WoodDoor, 6);
            var db = go.AddComponent<PhysicsDebris2D>();
            db.Init(new Vector2(dir * 11f, 2.2f), -dir * 680f, 0.28f, this, false, true, 1.8f);
        }

        public void SpawnShellCasing(Vector2 pos, float dir, bool shotgun)
        {
            var go = MakeRect("Casing", pos.x, pos.y, 0.14f, 0.06f, shotgun ? Palette.BloodCrimson : Palette.SodiumAmber, 4);
            var db = go.AddComponent<PhysicsDebris2D>();
            db.Init(new Vector2(-dir * UnityEngine.Random.Range(1.4f, 2.8f), UnityEngine.Random.Range(2.4f, 4.2f)), UnityEngine.Random.Range(-720f, 720f), 0.03f, this, false, false, -1f);
            db.Restitution = 0.52f;
        }

        public void SpawnGlassShards(Vector2 pos, float dir)
        {
            DarksynthAudio.Instance?.PlaySfx("glass");
            for (int i = 0; i < 14; i++)
            {
                var go = MakeRect("Shard", pos.x, pos.y + UnityEngine.Random.Range(-0.8f, 0.8f), 0.18f, 0.09f, Palette.FreezerBlue, 5);
                var db = go.AddComponent<PhysicsDebris2D>();
                db.Init(new Vector2(dir * UnityEngine.Random.Range(1.8f, 6.2f), UnityEngine.Random.Range(-1f, 3.8f)), UnityEngine.Random.Range(-800f, 800f), 0.04f, this, false, false, -1f);
                db.Restitution = 0.44f;
            }
            AlertNearby(pos, 7.5f);
        }

        private void ClearWorld()
        {
            if (WorldRoot != null) Destroy(WorldRoot.gameObject);
            WorldRoot = new GameObject("WorldRoot").transform;
            Solids.Clear(); Doors.Clear(); GlassPanes.Clear(); Lasers.Clear();
            Barrels.Clear(); Props.Clear(); Enemies.Clear(); Bullets.Clear(); Lamps.Clear();
            Crates.Clear(); Cables.Clear(); Replay.Reset();
            _exitGlow = null; Player = null;
        }

        private void BuildTitleBackdrop()
        {
            ClearWorld();
            var t = Palette.GetTheme(LevelTheme.Transit);
            BuildSkyline(t);
            SpawnRain(true);
            // Rooftop silhouette ledge + Kai + flowing red scarf
            MakeRect("Ledge", 8.2f, 0f, 8.0f, 1.9f, Palette.VoidShadow, -1);
            MakeRect("LedgeRim", 8.2f, 1.9f, 8.0f, 0.06f, Palette.RimCyan, 0);
            MakeRect("EclipseMoon", 10.2f, 4.4f, 3.0f, 3.0f, Palette.WithAlpha(Palette.BloodCrimson, 0.25f), -9, RuntimeSprites.Circle);
            var hero = MakeRect("HeroSil", 12.1f, 1.96f, 0.45f, 1.5f, Palette.Abyss, 1);
            MakeRect("HeroEye", 12.42f, 3.24f, 0.14f, 0.06f, Palette.RimCyan, 2);
            var blade = MakeRect("HeroBlade", 12.5f, 2.75f, 1.7f, 0.05f, Palette.PaperWhite, 2);
            blade.transform.rotation = Quaternion.Euler(0, 0, 42);
            var scarf = MakeRect("HeroScarf", 10.6f, 3.0f, 1.6f, 0.12f, Palette.BloodCrimson, 1);
            scarf.transform.rotation = Quaternion.Euler(0, 0, 12);
            hero.name = "TitleSamurai";
        }

        public void LoadLevel(LevelData lvl, bool resetDeaths)
        {
            CurrentLevel = lvl;
            ClearWorld();
            if (resetDeaths) Deaths = 0;
            RunTime = 0f; Deflects = 0; StyleHits = 0;
            Chrono = 100f; SlowmoActive = false; RoomCleared = false; Rewinding = false; Replaying = false;
            _replayBuf.Clear(); _replayClock = 0f;

            var t = Palette.GetTheme(lvl.theme);
            MainCam.backgroundColor = t.bgTop;
            BuildSkyline(t);
            SpawnRain(lvl.rain != "none");

            // Solids & one-way catwalks
            foreach (var s in lvl.solids)
            {
                var go = MakeRect(s.oneWay ? "Catwalk" : "Wall", s.x, s.y, s.w, s.h, s.oneWay ? Palette.SlateEdge : t.wall, 0);
                MakeRect("Edge", s.x, s.y + s.h - 0.06f, s.w, 0.06f, s.oneWay ? t.accent : t.wallEdge, 1);
                Solids.Add(new SolidBlock { rect = new Rect(s.x, s.y, s.w, s.h), oneWay = s.oneWay, go = go });
            }

            // Doors
            foreach (var d in lvl.doors)
            {
                var go = MakeRect("Door", d.x, d.y, d.w, d.h, Palette.WoodDoor, 2);
                Doors.Add(new DoorProp { rect = new Rect(d.x, d.y, d.w, d.h), go = go, sr = go.GetComponent<SpriteRenderer>() });
            }

            // Glass panes
            foreach (var g in lvl.glass)
            {
                var go = MakeRect("Glass", g.x, g.y, g.w, g.h, Palette.GlassTint, 2);
                GlassPanes.Add(new GlassPane { rect = new Rect(g.x, g.y, g.w, g.h), go = go });
            }

            // Lasers
            foreach (var l in lvl.lasers)
            {
                var go = MakeRect("Laser", l.x, l.y, 0.1f, l.h, Palette.BloodCrimson, 3);
                Lasers.Add(new LaserTripwire { def = l, rect = new Rect(l.x, l.y, 0.1f, l.h), go = go, sr = go.GetComponent<SpriteRenderer>() });
            }

            // Barrels
            foreach (var b in lvl.barrels)
            {
                var go = MakeRect("Barrel", b.x - 0.2f, b.y, 0.4f, 0.65f, Palette.BloodCrimson, 2);
                MakeRect("Band", b.x - 0.2f, b.y + 0.28f, 0.4f, 0.1f, Palette.SodiumAmber, 3);
                Barrels.Add(new ExplosiveBarrel { pos = new Vector2(b.x, b.y + 0.32f), go = go });
            }

            // Throwables
            foreach (var p in lvl.props)
            {
                Color c = p.type == "vial" ? Palette.RimCyan : p.type == "cleaver" ? Palette.PaperWhite : Palette.SodiumAmber;
                var go = MakeRect("Prop_" + p.type, p.x - 0.12f, p.y - 0.12f, 0.24f, 0.24f, c, 3);
                Props.Add(new ThrowableItem { type = p.type, pos = new Vector2(p.x, p.y), go = go });
            }

            // Neon world signage
            foreach (var sg in lvl.signs)
            {
                var sgo = new GameObject("Sign_" + sg.text);
                sgo.transform.SetParent(WorldRoot);
                sgo.transform.position = new Vector3(sg.x, sg.y, 0);
                var tm = sgo.AddComponent<TextMesh>();
                tm.text = sg.text;
                tm.fontSize = 36;
                tm.characterSize = 0.11f;
                tm.anchor = TextAnchor.MiddleCenter;
                tm.color = sg.color;
                tm.GetComponent<MeshRenderer>().sortingOrder = -2;
            }

            // Exit glow zone
            if (!lvl.hub && !lvl.bossRoom && lvl.exitZone.width > 0)
            {
                var exGo = MakeRect("ExitGlow", lvl.exitZone.x, lvl.exitZone.y, lvl.exitZone.width, lvl.exitZone.height, Palette.WithAlpha(Palette.RimCyan, 0f), -1);
                _exitGlow = exGo.GetComponent<SpriteRenderer>();
            }

            // Hub interactive props (Cassette Deck + Unit 4A Door + Crane!)
            if (lvl.hub)
            {
                MakeRect("Desk", 4.1f, LevelDefinitions.FLOOR_Y, 2.2f, 0.9f, Palette.Hex("#241926"), 1);
                MakeRect("Deck", 4.8f, LevelDefinitions.FLOOR_Y + 0.9f, 0.8f, 0.26f, Palette.RimCyan, 2);
                MakeRect("Window", 7.0f, 3.0f, 3.2f, 2.8f, Palette.WithAlpha(Palette.ArcadeMagenta, 0.16f), -2);
                MakeRect("Door4A", 12.2f, LevelDefinitions.FLOOR_Y, 1.35f, 2.45f, Palette.Hex("#2A1E28"), 1);
                MakeRect("DoorLight", 12.28f, LevelDefinitions.FLOOR_Y, 1.19f, 0.08f, Palette.SodiumAmber, 2);
                MakeRect("PaperCrane", 11.7f, LevelDefinitions.FLOOR_Y, 0.4f, 0.4f, Palette.PureWhite, 3, RuntimeSprites.PaperCrane);
            }

            // Enemies & bosses
            foreach (var e in lvl.enemies)
            {
                var ego = new GameObject("Enemy_" + e.type);
                ego.transform.SetParent(WorldRoot);
                var ai = ego.AddComponent<EnemyAI2D>();
                ai.Init(e, this);
                Enemies.Add(ai);
            }

            // Pendulum swinging overhead lamps + Verlet dangling power cables + destructible crates!
            if (!lvl.hub && lvl.theme != LevelTheme.Clinic)
            {
                Color lCol = lvl.theme == LevelTheme.Storage ? Palette.FreezerBlue : lvl.theme == LevelTheme.Arcade ? Palette.ArcadeMagenta : Palette.SodiumAmber;
                foreach (float lx in new[] { 3.0f, 6.8f, 10.6f, 13.8f })
                {
                    var lg = new GameObject("Lamp_" + lx);
                    lg.transform.SetParent(WorldRoot);
                    var pl = lg.AddComponent<PendulumLamp>();
                    pl.Init(new Vector2(lx, 8.6f), lCol, UnityEngine.Random.Range(-0.08f, 0.08f));
                    Lamps.Add(pl);
                }
                foreach (var pair in new[] { (0.6f, 6.0f), (6.2f, 11.4f), (11.6f, 15.4f) })
                {
                    var cg = new GameObject("Cable_" + pair.Item1);
                    cg.transform.SetParent(WorldRoot);
                    var vc = cg.AddComponent<VerletCable2D>();
                    vc.Init(new Vector2(pair.Item1, 8.55f), new Vector2(pair.Item2, 8.55f), UnityEngine.Random.Range(0.7f, 1.15f));
                    Cables.Add(vc);
                }
            }
            if (!lvl.hub && !lvl.bossRoom)
            {
                for (int ci = 0; ci < 2; ci++)
                {
                    var crGo = new GameObject("Crate_" + ci);
                    crGo.transform.SetParent(WorldRoot);
                    var cr = crGo.AddComponent<CrateProp2D>();
                    cr.Init(new Vector2(ci == 0 ? 3.5f : 11.8f, LevelDefinitions.FLOOR_Y), ci == 1, this);
                    Crates.Add(cr);
                }
            }

            // Player Kai
            var pgo = new GameObject("Player_Kai");
            pgo.transform.SetParent(WorldRoot);
            Player = pgo.AddComponent<PlayerController2D>();
            Player.Init(lvl.spawn, this);
        }

        private void BuildSkyline(Palette.ThemeSet t)
        {
            MakeRect("SkyBg", 0f, 0f, 16f, 9f, t.bgTop, -20);
            MakeRect("SkyHorizon", 0f, 0.9f, 16f, 4.2f, Palette.WithAlpha(t.bgBot, 0.72f), -19);
            System.Random rng = new System.Random((int)(CurrentLevel?.theme ?? LevelTheme.Transit) * 17 + 7);
            for (int i = 0; i < 16; i++)
            {
                float bw = 0.75f + (float)rng.NextDouble() * 0.9f;
                float bh = 2.0f + (float)rng.NextDouble() * 4.4f;
                float bx = i * 1.05f - 0.3f;
                Color bCol = t.lightMode ? Palette.WithAlpha(Palette.ClinicMarble, 0.7f) : Palette.WithAlpha(Palette.Abyss, 0.85f);
                MakeRect("Tower" + i, bx, 0.9f, bw, bh, bCol, -15);
                if (!t.lightMode)
                {
                    for (int w = 0; w < 3; w++)
                    {
                        float wy = 1.6f + (float)rng.NextDouble() * (bh - 1.2f);
                        float wx = bx + 0.14f + (float)rng.NextDouble() * (bw - 0.3f);
                        MakeRect("Win", wx, wy, 0.10f, 0.16f, Palette.WithAlpha(w == 0 ? t.accent : t.accent2, 0.38f), -14);
                    }
                }
            }
            if (t.lightMode)
            {
                // Stark red architectural clinic trim stripes
                MakeRect("ClinicStripeTop", 0f, 8.48f, 16f, 0.08f, Palette.ClinicRed, -1);
                MakeRect("ClinicStripeBot", 0f, 0.9f, 16f, 0.08f, Palette.ClinicRed, -1);
            }
        }

        private void SpawnRain(bool active)
        {
            if (!active) return;
            var rgo = new GameObject("RainSystem");
            rgo.transform.SetParent(WorldRoot);
            rgo.transform.position = new Vector3(8f, 9.2f, 0f);
            _rainPs = rgo.AddComponent<ParticleSystem>();
            var main = _rainPs.main;
            main.startLifetime = 1.2f;
            main.startSpeed = 12f;
            main.startSizeX = 0.025f;
            main.startSizeY = 0.42f;
            main.startSize3D = true;
            main.maxParticles = 140;
            main.startColor = Palette.WithAlpha(Palette.PaperWhite, 0.25f);
            var em = _rainPs.emission; em.rateOverTime = 110f;
            var sh = _rainPs.shape; sh.shapeType = ParticleSystemShapeType.Box; sh.scale = new Vector3(18f, 0.1f, 0.1f);
            var vel = _rainPs.velocityOverLifetime; vel.enabled = true;
            vel.x = new ParticleSystem.MinMaxCurve(-2.5f);
            vel.y = new ParticleSystem.MinMaxCurve(-12f);
            vel.z = new ParticleSystem.MinMaxCurve(0f);
            var rend = rgo.GetComponent<ParticleSystemRenderer>();
            rend.sortingOrder = -5;
            rend.sharedMaterial = new Material(Shader.Find("Sprites/Default"));
        }

        public GameObject MakeRect(string name, float x, float y, float w, float h, Color color, int order, Sprite sprite = null)
        {
            var go = new GameObject(name);
            go.transform.SetParent(WorldRoot);
            go.transform.position = new Vector3(x + w * 0.5f, y + h * 0.5f, 0f);
            go.transform.localScale = new Vector3(w, h, 1f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = sprite != null ? sprite : RuntimeSprites.White;
            sr.color = color;
            sr.sortingOrder = order;
            return go;
        }

        public void SpawnParticles(Vector2 pos, Color col, int count, float speed = 5f, float life = 0.42f)
        {
            for (int i = 0; i < count; i++)
            {
                var go = new GameObject("Pt");
                go.transform.SetParent(WorldRoot);
                go.transform.position = pos;
                float ang = UnityEngine.Random.Range(0f, Mathf.PI * 2f);
                var sr = go.AddComponent<SpriteRenderer>();
                sr.sprite = RuntimeSprites.White;
                sr.color = col;
                sr.sortingOrder = 10;
                float sz = UnityEngine.Random.Range(0.06f, 0.14f);
                go.transform.localScale = Vector3.one * sz;
                var fx = go.AddComponent<SimpleParticle>();
                fx.vel = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * UnityEngine.Random.Range(speed * 0.35f, speed);
                fx.life = life * UnityEngine.Random.Range(0.6f, 1.2f);
            }
        }

        public void StampBlood(Vector2 pos, Vector2 dir, int count)
        {
            for (int i = 0; i < count; i++)
            {
                Vector2 offset = dir.normalized * UnityEngine.Random.Range(0.1f, 1.6f) + UnityEngine.Random.insideUnitCircle * 0.65f;
                Vector2 bp = new Vector2(Mathf.Clamp(pos.x + offset.x, 0.4f, 15.6f), Mathf.Clamp(pos.y + offset.y, LevelDefinitions.FLOOR_Y, 8.4f));
                MakeRect("Blood", bp.x, bp.y, UnityEngine.Random.Range(0.08f, 0.24f), UnityEngine.Random.Range(0.05f, 0.14f),
                    i % 3 == 0 ? Palette.BloodCrimson : Palette.BloodDark, -3, RuntimeSprites.Circle);
            }
            MakeRect("BloodPool", pos.x - 0.35f, LevelDefinitions.FLOOR_Y - 0.02f, 0.7f, 0.07f, Palette.BloodDark, -2);
        }

        public void SpawnFloatingText(Vector2 pos, string txt, Color col)
        {
            var go = new GameObject("FloatTxt");
            go.transform.SetParent(WorldRoot);
            go.transform.position = pos;
            var tm = go.AddComponent<TextMesh>();
            tm.text = txt; tm.fontSize = 30; tm.characterSize = 0.08f; tm.anchor = TextAnchor.MiddleCenter; tm.color = col;
            tm.GetComponent<MeshRenderer>().sortingOrder = 20;
            go.AddComponent<FloatingLabel>();
        }

        public void FireBullet(Vector2 pos, Vector2 vel, Color color, int ownerId, bool deflected = false)
        {
            var go = new GameObject("Bullet");
            go.transform.SetParent(WorldRoot);
            go.transform.position = pos;
            var b = go.AddComponent<Bullet2D>();
            b.Init(vel, color, ownerId, deflected, this);
            Bullets.Add(b);
        }

        public void AlertNearby(Vector2 pos, float radius)
        {
            foreach (var e in Enemies)
                if (e != null && e.Alive && !e.Alerted && Vector2.Distance(pos, e.Center) <= radius)
                    e.Alert();
        }

        public void KillPlayer(string reason)
        {
            if (Rewinding || RoomCleared || State != GameState.Playing) return;
            Deaths++;
            SlowmoActive = false;
            AddShake(0.32f);
            DarksynthAudio.Instance?.PlaySfx("death");
            StampBlood(Player.Center, Vector2.left * Player.Facing, 16);
            Rewinding = true;
            _rewindTimer = 0.72f;
            _rewindMsg = reason == "LASER" ? "SL-09 // VAPORIZED." : "NO. THAT WON'T WORK.";
        }

        public void StartDialogue(string scriptId, Action onDone)
        {
            ActiveScript = StoryData.GetScript(scriptId);
            _onDialogueDone = onDone;
            SetState(GameState.Dialogue);
            if (ActiveScript.Count > 0)
            {
                var first = new List<DialogueNode>(ActiveScript.Values)[0];
                EnterNode(first);
            }
        }

        private void EnterNode(DialogueNode node)
        {
            ActiveNode = node;
            ActiveDialogueText = "";
            DialogueElapsed = 0f;
            InterruptOpen = false;
            InterruptLeft = node.interruptDuration;
            if (!string.IsNullOrEmpty(node.flagKey))
            {
                PlayerPrefs.SetInt("rz_flag_" + node.flagKey, 1);
                PlayerPrefs.Save();
            }
        }

        public void ChooseOption(ChoiceOption opt)
        {
            if (opt == null) return;
            if (opt.interrupt) { DarksynthAudio.Instance?.PlaySfx("interrupt"); AddShake(0.14f); }
            else DarksynthAudio.Instance?.PlaySfx("ui");
            if (!string.IsNullOrEmpty(opt.flagKey)) PlayerPrefs.SetInt("rz_flag_" + opt.flagKey, 1);
            if (!string.IsNullOrEmpty(ActiveNode.triggerEnding)) { ShowEnding(ActiveNode.triggerEnding); return; }
            if (!string.IsNullOrEmpty(opt.next) && ActiveScript.TryGetValue(opt.next, out DialogueNode nxt)) EnterNode(nxt);
            else { var cb = _onDialogueDone; _onDialogueDone = null; cb?.Invoke(); }
        }

        public void AdvanceDialogue()
        {
            if (ActiveNode == null) return;
            if (ActiveDialogueText.Length < ActiveNode.text.Length) { ActiveDialogueText = ActiveNode.text; return; }
            if (ActiveNode.choices.Count > 0) return;
            if (!string.IsNullOrEmpty(ActiveNode.triggerEnding)) { ShowEnding(ActiveNode.triggerEnding); return; }
            if (!string.IsNullOrEmpty(ActiveNode.next) && ActiveScript.TryGetValue(ActiveNode.next, out DialogueNode nxt)) EnterNode(nxt);
            else { var cb = _onDialogueDone; _onDialogueDone = null; cb?.Invoke(); }
        }

        private void ShowEnding(string kind)
        {
            EndingKind = kind;
            DarksynthAudio.Instance?.PlayTrack(kind == "true" ? "orchid" : "rain");
            SetState(GameState.Ending);
        }

        public string ComputeRank()
        {
            float score = 100f - Deaths * 20f - Mathf.Max(0f, RunTime - 18f) * 1.4f + Deflects * 8f + StyleHits * 6f;
            if (Deaths == 0 && score >= 95f) return "S+";
            if (score >= 82f) return "S";
            if (score >= 64f) return "A";
            if (score >= 46f) return "B";
            return "C";
        }

        private void Update()
        {
            if (RedshiftInput.MuteDown) DarksynthAudio.Instance?.ToggleMute();

            // Dynamic camera look-ahead toward mouse/player + micro zoom punch!
            _camZoom = Mathf.Lerp(_camZoom, _camZoomTarget, Mathf.Clamp01(Time.unscaledDeltaTime * 12f));
            _camZoomTarget = Mathf.Lerp(_camZoomTarget, 4.5f, Mathf.Clamp01(Time.unscaledDeltaTime * 6f));
            MainCam.orthographicSize = _camZoom;
            if (State == GameState.Playing && Player != null)
            {
                Vector2 mw = RedshiftInput.MouseWorld(MainCam);
                Vector3 tgtOff = new Vector3(Mathf.Clamp((mw.x - Player.Center.x) * 0.04f, -0.35f, 0.35f), Mathf.Clamp((mw.y - Player.Center.y) * 0.03f, -0.2f, 0.2f), 0);
                _camOffset = Vector3.Lerp(_camOffset, tgtOff, Mathf.Clamp01(Time.unscaledDeltaTime * 6f));
            }
            else _camOffset = Vector3.zero;
            if (ComboTimer > 0f) { ComboTimer -= Time.unscaledDeltaTime; if (ComboTimer <= 0f) ComboCount = 0; }

            // Camera shake decay
            if (_shake > 0.001f)
            {
                MainCam.transform.position = _camBasePos + _camOffset + (Vector3)(UnityEngine.Random.insideUnitCircle * _shake);
                _shake = Mathf.MoveTowards(_shake, 0f, Time.unscaledDeltaTime * 2.2f);
            }
            else if (State == GameState.Title)
            {
                MainCam.transform.position = _camBasePos + new Vector3(Mathf.Sin(Time.unscaledTime * 0.35f) * 0.25f, 0f, 0f);
            }
            else MainCam.transform.position = _camBasePos + _camOffset;

            // Dialogue update
            if (State == GameState.Dialogue && ActiveNode != null)
            {
                DialogueElapsed += Time.unscaledDeltaTime;
                int targetLen = Mathf.Min(ActiveNode.text.Length, Mathf.FloorToInt(DialogueElapsed * 48f));
                if (targetLen > ActiveDialogueText.Length)
                {
                    ActiveDialogueText = ActiveNode.text.Substring(0, targetLen);
                    DarksynthAudio.Instance?.PlayVoice(ActiveNode.speaker);
                }
                if (ActiveNode.interruptChoice != null && DialogueElapsed >= ActiveNode.interruptAfter)
                {
                    InterruptOpen = InterruptLeft > 0f;
                    if (InterruptOpen) InterruptLeft -= Time.unscaledDeltaTime;
                }
                if (RedshiftInput.Choice1Down && InterruptOpen && ActiveNode.interruptChoice != null) ChooseOption(ActiveNode.interruptChoice);
                else if (RedshiftInput.Choice1Down && ActiveNode.choices.Count > 0 && ActiveDialogueText.Length >= ActiveNode.text.Length) ChooseOption(ActiveNode.choices[0]);
                else if (RedshiftInput.Choice2Down && ActiveNode.choices.Count > 1 && ActiveDialogueText.Length >= ActiveNode.text.Length) ChooseOption(ActiveNode.choices[1]);
                else if (RedshiftInput.AdvanceDown) AdvanceDialogue();
                return;
            }

            if (State != GameState.Playing) return;

            if (RedshiftInput.PauseDown) { SetState(GameState.Paused); return; }
            if (RedshiftInput.RetryDown && !Rewinding) { RestartRoom(); return; }

            // VHS Death Rewind
            if (Rewinding)
            {
                _rewindTimer -= Time.unscaledDeltaTime;
                Time.timeScale = 0.05f;
                GameUI.Instance?.ShowVHS("<< REW", _rewindMsg);
                if (_rewindTimer <= 0f) { Time.timeScale = 1f; GameUI.Instance?.HideVHS(); RestartRoom(); }
                return;
            }

            // Hitstop freeze
            if (_hitstop > 0f)
            {
                _hitstop -= Time.unscaledDeltaTime;
                Time.timeScale = 0.04f;
                return;
            }

            // Chronos SL-09 slow-motion dilation
            bool wantSlow = CurrentLevel != null && !CurrentLevel.hub && RedshiftInput.SlowmoHeld && Chrono > 1f;
            SlowmoActive = wantSlow;
            if (wantSlow) Chrono = Mathf.Max(0f, Chrono - 30f * Time.unscaledDeltaTime);
            else Chrono = Mathf.Min(100f, Chrono + 18f * Time.unscaledDeltaTime);
            Time.timeScale = Mathf.Lerp(Time.timeScale, SlowmoActive ? 0.26f : 1.0f, Mathf.Clamp01(Time.unscaledDeltaTime * 18f));
            DarksynthAudio.Instance?.SetSlowmo(SlowmoActive);

            // Dynamic URP post-FX response to slow-mo!
            if (_vignette != null) { _vignette.intensity.value = Mathf.Lerp(_vignette.intensity.value, SlowmoActive ? 0.52f : 0.26f, Time.unscaledDeltaTime * 10f); _vignette.color.value = SlowmoActive ? Palette.BloodCrimson : Palette.Abyss; }
            if (_chrom != null) _chrom.intensity.value = Mathf.Lerp(_chrom.intensity.value, SlowmoActive ? 0.55f : 0.04f, Time.unscaledDeltaTime * 10f);

            if (CurrentLevel != null && !CurrentLevel.hub && !RoomCleared) { RunTime += Time.unscaledDeltaTime; Replay.Record(Time.deltaTime, Player); }

            // Update lasers
            foreach (var l in Lasers)
            {
                float phase = ((Time.time + l.def.offset) % l.def.period) / l.def.period;
                l.active = phase < l.def.onRatio;
                l.sr.color = l.active ? Palette.BloodCrimson : (phase > 0.85f ? Palette.WithAlpha(Palette.BloodCrimson, 0.35f) : Palette.WithAlpha(Palette.BloodCrimson, 0.04f));
            }

            // Hub interaction (Cassette deck & Mina Door 4A)
            if (CurrentLevel != null && CurrentLevel.hub && Player != null && RedshiftInput.InteractDown)
            {
                float px = Player.Center.x;
                if (Mathf.Abs(px - 5.2f) < 1.2f) GameUI.Instance?.ToggleJukebox(true);
                else if (Mathf.Abs(px - 12.8f) < 1.3f) StartDialogue("minaDoor", () => AdvanceFlow(CurrentFlowId));
            }

            // Check clear & exit
            if (CurrentLevel != null && !CurrentLevel.hub && !RoomCleared)
            {
                int alive = 0;
                foreach (var e in Enemies) if (e != null && e.Alive) alive++;
                if (_exitGlow != null) _exitGlow.color = alive == 0 ? Palette.WithAlpha(Palette.RimCyan, 0.28f + 0.16f * Mathf.Sin(Time.time * 8f)) : Color.clear;
                if (alive == 0 && (CurrentLevel.bossRoom || CurrentLevel.exitZone.Contains(Player.Center)))
                {
                    RoomCleared = true;
                    SlowmoActive = false;
                    DarksynthAudio.Instance?.PlaySfx("clear");
                    string next = StoryData.Flow[CurrentFlowId].next;
                    if (!string.IsNullOrEmpty(next)) PlayerPrefs.SetString("rz_last", next);
                    PlayerPrefs.SetString("rz_rank_" + CurrentLevel.id, ComputeRank());
                    PlayerPrefs.Save();
                    SetState(GameState.Summary);
                }
            }

            _ = _replayBuf; _ = _replayClock; _ = _replayPlayback;
        }
    }
}
