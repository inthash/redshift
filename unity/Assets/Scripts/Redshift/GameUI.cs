// REDSHIFT // uGUI Canvas Shell (zero OnGUI, zero TMP missing-asset crashes)
// Title, HUD, Boss Pips, Branching Dialogue + Portrait + Red-Bar INTERRUPT, Jukebox, Tape Select, Pause, Summary, Endings
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

namespace Redshift
{
    public class GameUI : MonoBehaviour
    {
        public static GameUI Instance { get; private set; }

        private Font _font;
        private Canvas _canvas;
        private GameObject _titlePanel, _hudPanel, _dlgPanel, _pausePanel, _summaryPanel, _endPanel, _jbPanel, _tapesPanel, _vhsPanel;
        private Image _chronoFill, _slowOverlay, _dlgPortrait, _dlgBar, _dlgTimerFill;
        private Text _chronoPct, _tapeTxt, _roomTxt, _hostileTxt, _timerTxt, _itemTxt, _interactTxt, _goTxt;
        private GameObject _bossBar;
        private Text _bossName, _bossTitle;
        private Image[] _bossPips = new Image[5];
        private Text _dlgSpeaker, _dlgRole, _dlgBody, _dlgIntHint, _dlgC1, _dlgC2;
        private Button _dlgBtn1, _dlgBtn2, _dlgBtnInt;
        private Text _sumTape, _sumRank, _sumStats, _endTag, _endTitle, _endBody, _vhsMode, _vhsMsg, _jbNow;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (FindFirstObjectByType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
#if ENABLE_INPUT_SYSTEM
                es.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
#else
                es.AddComponent<StandaloneInputModule>();
#endif
            }
            BuildCanvas();
        }

        private void BuildCanvas()
        {
            var cgo = new GameObject("REDSHIFT_Canvas");
            cgo.transform.SetParent(transform);
            _canvas = cgo.AddComponent<Canvas>();
            _canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var sc = cgo.AddComponent<CanvasScaler>();
            sc.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            sc.referenceResolution = new Vector2(1280, 720);
            cgo.AddComponent<GraphicRaycaster>();

            _slowOverlay = MakePanel(cgo.transform, "SlowmoTint", new Vector2(0, 0), new Vector2(1, 1), Color.clear).GetComponent<Image>();
            _slowOverlay.raycastTarget = false;

            BuildTitlePanel(cgo.transform);
            BuildHudPanel(cgo.transform);
            BuildDialoguePanel(cgo.transform);
            BuildVhsPanel(cgo.transform);
            BuildPausePanel(cgo.transform);
            BuildSummaryPanel(cgo.transform);
            BuildEndingPanel(cgo.transform);
            BuildJukeboxPanel(cgo.transform);
            BuildTapesPanel(cgo.transform);
        }

        private void BuildTitlePanel(Transform root)
        {
            _titlePanel = MakePanel(root, "TitlePanel", new Vector2(0, 0), new Vector2(1, 1), Palette.WithAlpha(Palette.Abyss, 0.35f));
            MakeText(_titlePanel.transform, "Eyebrow", "NEW HALCYON ARCHIVE // 1994", 14, Palette.RimCyan, new Vector2(80, -140), new Vector2(560, 30), TextAnchor.MiddleLeft, true);
            MakeText(_titlePanel.transform, "Logo", "REDSHIFT", 82, Palette.PaperWhite, new Vector2(76, -180), new Vector2(620, 110), TextAnchor.MiddleLeft, true);
            MakeText(_titlePanel.transform, "Sub", "A PRECOGNITION NOIR  •  CASE FILE SL-09", 14, Palette.SodiumAmber, new Vector2(80, -295), new Vector2(560, 30), TextAnchor.MiddleLeft, true);

            MakeButton(_titlePanel.transform, "BtnPlay", "PLAY", new Vector2(80, -350), new Vector2(280, 46), Palette.BloodCrimson, () => GameManager.Instance.StartCampaign());
            MakeButton(_titlePanel.transform, "BtnCont", "CONTINUE", new Vector2(80, -406), new Vector2(280, 44), Palette.SlateEdge, () => GameManager.Instance.ContinueCampaign());
            MakeButton(_titlePanel.transform, "BtnTapes", "TAPE SELECT", new Vector2(80, -460), new Vector2(280, 44), Palette.SlateEdge, () => _tapesPanel.SetActive(true));
            MakeButton(_titlePanel.transform, "BtnJb", "CASSETTE DECK", new Vector2(80, -514), new Vector2(280, 44), Palette.SlateEdge, () => ToggleJukebox(true));
            MakeText(_titlePanel.transform, "Foot", "6 ORIGINAL DARKSYNTH TRACKS • VHS REWIND • BRANCHING STORY", 12, Palette.MutedLavender, new Vector2(80, -610), new Vector2(640, 26), TextAnchor.MiddleLeft, true);
        }

        private void BuildHudPanel(Transform root)
        {
            _hudPanel = MakePanel(root, "HudPanel", Vector2.zero, Vector2.one, Color.clear);
            _hudPanel.GetComponent<Image>().raycastTarget = false;

            // SL-09 Chronos meter top-left
            var cBox = MakePanel(_hudPanel.transform, "ChronoBox", new Vector2(0, 1), new Vector2(0, 1), Palette.PanelBg);
            SetRect(cBox, new Vector2(18, -16), new Vector2(210, 48), new Vector2(0, 1));
            MakeText(cBox.transform, "CLab", "SL-09", 12, Palette.SodiumAmber, new Vector2(10, -6), new Vector2(80, 18), TextAnchor.MiddleLeft, true);
            _chronoPct = MakeText(cBox.transform, "CPct", "100%", 12, Palette.RimCyan, new Vector2(115, -6), new Vector2(85, 18), TextAnchor.MiddleRight, true);
            var trk = MakePanel(cBox.transform, "Track", new Vector2(0, 0), new Vector2(1, 0), Palette.WithAlpha(Palette.PaperWhite, 0.14f));
            SetRect(trk, new Vector2(10, 10), new Vector2(-20, 9), new Vector2(0, 0), true);
            _chronoFill = MakePanel(trk.transform, "Fill", Vector2.zero, Vector2.one, Palette.RimCyan).GetComponent<Image>();

            // Tape & Room header top-center
            var hBox = MakePanel(_hudPanel.transform, "HeaderBox", new Vector2(0.5f, 1), new Vector2(0.5f, 1), Palette.PanelBg);
            SetRect(hBox, new Vector2(0, -14), new Vector2(360, 46), new Vector2(0.5f, 1));
            _tapeTxt = MakeText(hBox.transform, "Tape", "TAPE 01", 13, Palette.PaperWhite, new Vector2(0, -4), new Vector2(360, 22), TextAnchor.MiddleCenter, true);
            _roomTxt = MakeText(hBox.transform, "Room", "PLATFORM A", 10, Palette.RimCyan, new Vector2(0, -24), new Vector2(360, 18), TextAnchor.MiddleCenter, true);

            // Right telemetry box
            var rBox = MakePanel(_hudPanel.transform, "RightBox", new Vector2(1, 1), new Vector2(1, 1), Palette.PanelBg);
            SetRect(rBox, new Vector2(-18, -14), new Vector2(180, 52), new Vector2(1, 1));
            _hostileTxt = MakeText(rBox.transform, "Hostiles", "HOSTILES: 0", 12, Palette.BloodCrimson, new Vector2(-10, -6), new Vector2(160, 18), TextAnchor.MiddleRight, true);
            _timerTxt = MakeText(rBox.transform, "Timer", "00:00.0", 18, Palette.PaperWhite, new Vector2(-10, -24), new Vector2(160, 24), TextAnchor.MiddleRight, true);

            _itemTxt = MakeText(_hudPanel.transform, "Item", "", 13, Palette.SodiumAmber, new Vector2(20, -72), new Vector2(220, 24), TextAnchor.MiddleLeft, true);
            _interactTxt = MakeText(_hudPanel.transform, "Interact", "[E] INTERACT", 14, Palette.SodiumAmber, new Vector2(0, -600), new Vector2(420, 28), TextAnchor.MiddleCenter, false, true);
            _goTxt = MakeText(_hudPanel.transform, "GoArrow", "GO  >>>", 26, Palette.RimCyan, new Vector2(-36, 0), new Vector2(180, 44), TextAnchor.MiddleRight, false, false, true);

            // Bottom keybind strip
            var kBar = MakePanel(_hudPanel.transform, "KeyStrip", new Vector2(0.5f, 0), new Vector2(0.5f, 0), Palette.WithAlpha(Palette.Abyss, 0.72f));
            SetRect(kBar, new Vector2(0, 10), new Vector2(820, 24), new Vector2(0.5f, 0));
            MakeText(kBar.transform, "Keys", "A/D MOVE   SPACE JUMP   S ROLL   LMB/J SLASH·DEFLECT   SHIFT/RMB REDSHIFT   F THROW   R RETRY   M MUTE", 11, Palette.MutedLavender, Vector2.zero, new Vector2(820, 24), TextAnchor.MiddleCenter, false, true);

            // Boss poise bar
            _bossBar = MakePanel(_hudPanel.transform, "BossHud", new Vector2(0.5f, 0), new Vector2(0.5f, 0), Palette.PanelBg);
            SetRect(_bossBar, new Vector2(0, 44), new Vector2(460, 56), new Vector2(0.5f, 0));
            _bossName = MakeText(_bossBar.transform, "BName", "ROUX", 18, Palette.PaperWhite, new Vector2(16, -6), new Vector2(220, 24), TextAnchor.MiddleLeft, true);
            _bossTitle = MakeText(_bossBar.transform, "BTitle", "", 10, Palette.BloodCrimson, new Vector2(-16, -10), new Vector2(220, 18), TextAnchor.MiddleRight, true);
            for (int i = 0; i < 5; i++)
            {
                var p = MakePanel(_bossBar.transform, "Pip" + i, new Vector2(0, 0), new Vector2(0, 0), Palette.BloodCrimson);
                SetRect(p, new Vector2(16 + i * 87, 10), new Vector2(80, 12), new Vector2(0, 0));
                _bossPips[i] = p.GetComponent<Image>();
            }
            _bossBar.SetActive(false);
        }

        private void BuildDialoguePanel(Transform root)
        {
            _dlgPanel = MakePanel(root, "DialogueOverlay", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.58f));
            var card = MakePanel(_dlgPanel.transform, "Card", new Vector2(0.5f, 0), new Vector2(0.5f, 0), Palette.PanelBg);
            SetRect(card, new Vector2(0, 32), new Vector2(960, 198), new Vector2(0.5f, 0));
            _dlgBar = MakePanel(card.transform, "Accent", new Vector2(0, 0), new Vector2(0, 1), Palette.RimCyan).GetComponent<Image>();
            SetRect(_dlgBar.gameObject, Vector2.zero, new Vector2(6, 0), new Vector2(0, 0), true);

            var pFrame = MakePanel(card.transform, "Portrait", new Vector2(0, 0.5f), new Vector2(0, 0.5f), Palette.Abyss);
            SetRect(pFrame, new Vector2(20, 12), new Vector2(130, 148), new Vector2(0, 0.5f));
            _dlgPortrait = pFrame.GetComponent<Image>();
            _dlgSpeaker = MakeText(card.transform, "Speaker", "KAI", 13, Palette.RimCyan, new Vector2(20, -172), new Vector2(130, 20), TextAnchor.MiddleCenter, true);
            _dlgRole = MakeText(card.transform, "Role", "", 11, Palette.MutedLavender, new Vector2(170, -16), new Vector2(400, 18), TextAnchor.MiddleLeft, true);
            _dlgIntHint = MakeText(card.transform, "IntHint", "!! INTERRUPT [1]", 12, Palette.BloodCrimson, new Vector2(-24, -16), new Vector2(240, 18), TextAnchor.MiddleRight, true);
            _dlgBody = MakeText(card.transform, "Body", "", 18, Palette.PaperWhite, new Vector2(170, -40), new Vector2(760, 68), TextAnchor.UpperLeft, true);
            _dlgBody.horizontalOverflow = HorizontalWrapMode.Wrap;

            _dlgTimerFill = MakePanel(card.transform, "IntBar", new Vector2(0, 0), new Vector2(0, 0), Palette.BloodCrimson).GetComponent<Image>();
            SetRect(_dlgTimerFill.gameObject, new Vector2(170, 74), new Vector2(750, 6), new Vector2(0, 0));

            _dlgBtnInt = MakeButton(card.transform, "BtnInt", "[1] INTERRUPT", new Vector2(170, -118), new Vector2(360, 32), Palette.BloodCrimson, () => { if (GameManager.Instance.ActiveNode?.interruptChoice != null) GameManager.Instance.ChooseOption(GameManager.Instance.ActiveNode.interruptChoice); });
            _dlgBtn1 = MakeButton(card.transform, "BtnC1", "[1]", new Vector2(170, -118), new Vector2(750, 30), Palette.SlateEdge, () => { if (GameManager.Instance.ActiveNode?.choices.Count > 0) GameManager.Instance.ChooseOption(GameManager.Instance.ActiveNode.choices[0]); });
            _dlgBtn2 = MakeButton(card.transform, "BtnC2", "[2]", new Vector2(170, -154), new Vector2(750, 30), Palette.SlateEdge, () => { if (GameManager.Instance.ActiveNode?.choices.Count > 1) GameManager.Instance.ChooseOption(GameManager.Instance.ActiveNode.choices[1]); });
            _dlgC1 = _dlgBtn1.GetComponentInChildren<Text>();
            _dlgC2 = _dlgBtn2.GetComponentInChildren<Text>();
            var bgBtn = _dlgPanel.AddComponent<Button>();
            bgBtn.transition = Selectable.Transition.None;
            bgBtn.onClick.AddListener(() => GameManager.Instance.AdvanceDialogue());
        }

        private void BuildVhsPanel(Transform root)
        {
            _vhsPanel = MakePanel(root, "VHS", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.BloodCrimson, 0.14f));
            _vhsPanel.GetComponent<Image>().raycastTarget = false;
            _vhsMode = MakeText(_vhsPanel.transform, "Mode", "<< REW", 22, Palette.PaperWhite, new Vector2(36, -28), new Vector2(220, 32), TextAnchor.MiddleLeft, true);
            _vhsMsg = MakeText(_vhsPanel.transform, "Msg", "NO. THAT WON'T WORK.", 36, Palette.PaperWhite, Vector2.zero, new Vector2(760, 64), TextAnchor.MiddleCenter, false, true);
            _vhsPanel.SetActive(false);
        }

        private void BuildPausePanel(Transform root)
        {
            _pausePanel = MakePanel(root, "Pause", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.78f));
            var b = MakePanel(_pausePanel.transform, "Box", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Palette.PanelBg);
            SetRect(b, Vector2.zero, new Vector2(360, 340), new Vector2(0.5f, 0.5f));
            MakeText(b.transform, "T", "PAUSED // TAPE HOLD", 16, Palette.RimCyan, new Vector2(0, -24), new Vector2(360, 28), TextAnchor.MiddleCenter, true);
            MakeButton(b.transform, "Res", "RESUME", new Vector2(40, -76), new Vector2(280, 42), Palette.BloodCrimson, () => GameManager.Instance.SetState(GameState.Playing));
            MakeButton(b.transform, "Rst", "RESTART ROOM (R)", new Vector2(40, -130), new Vector2(280, 42), Palette.SlateEdge, () => GameManager.Instance.RestartRoom());
            MakeButton(b.transform, "Jb", "CASSETTE DECK", new Vector2(40, -184), new Vector2(280, 42), Palette.SlateEdge, () => ToggleJukebox(true));
            MakeButton(b.transform, "Tit", "TITLE SCREEN", new Vector2(40, -238), new Vector2(280, 42), Palette.SlateEdge, () => GameManager.Instance.GoTitle());
        }

        private void BuildSummaryPanel(Transform root)
        {
            _summaryPanel = MakePanel(root, "Summary", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.80f));
            var b = MakePanel(_summaryPanel.transform, "Box", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Palette.PanelBg);
            SetRect(b, Vector2.zero, new Vector2(420, 380), new Vector2(0.5f, 0.5f));
            _sumTape = MakeText(b.transform, "Tape", "TAPE 01 CLEARED", 13, Palette.RimCyan, new Vector2(0, -24), new Vector2(420, 24), TextAnchor.MiddleCenter, true);
            _sumRank = MakeText(b.transform, "Rank", "S", 82, Palette.SodiumAmber, new Vector2(0, -56), new Vector2(420, 96), TextAnchor.MiddleCenter, true);
            _sumStats = MakeText(b.transform, "Stats", "", 15, Palette.PaperWhite, new Vector2(0, -168), new Vector2(360, 74), TextAnchor.MiddleCenter, true);
            MakeButton(b.transform, "Next", "NEXT TAPE >>>", new Vector2(70, -258), new Vector2(280, 46), Palette.BloodCrimson, () => GameManager.Instance.AdvanceFlow(GameManager.Instance.CurrentFlowId));
            MakeButton(b.transform, "Retry", "REPLAY ROOM", new Vector2(70, -314), new Vector2(280, 40), Palette.SlateEdge, () => GameManager.Instance.RestartRoom());
        }

        private void BuildEndingPanel(Transform root)
        {
            _endPanel = MakePanel(root, "Ending", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.92f));
            _endTag = MakeText(_endPanel.transform, "Tag", "TAPE 05 // END", 14, Palette.RimCyan, new Vector2(0, -170), new Vector2(780, 28), TextAnchor.MiddleCenter, true);
            _endTitle = MakeText(_endPanel.transform, "Title", "STOP RECORDING", 56, Palette.PaperWhite, new Vector2(0, -210), new Vector2(780, 76), TextAnchor.MiddleCenter, true);
            _endBody = MakeText(_endPanel.transform, "Body", "", 18, Palette.PaperWhite, new Vector2(0, -310), new Vector2(740, 140), TextAnchor.MiddleCenter, true);
            _endBody.horizontalOverflow = HorizontalWrapMode.Wrap;
            MakeButton(_endPanel.transform, "EndTit", "RETURN TO TITLE", new Vector2(500, -500), new Vector2(280, 46), Palette.BloodCrimson, () => GameManager.Instance.GoTitle());
        }

        private void BuildJukeboxPanel(Transform root)
        {
            _jbPanel = MakePanel(root, "Jukebox", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.84f));
            var b = MakePanel(_jbPanel.transform, "Box", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Palette.PanelBg);
            SetRect(b, Vector2.zero, new Vector2(560, 440), new Vector2(0.5f, 0.5f));
            MakeText(b.transform, "T", "CASSETTE DECK // ORIGINAL DARKSYNTH", 14, Palette.RimCyan, new Vector2(24, -18), new Vector2(460, 26), TextAnchor.MiddleLeft, true);
            for (int i = 0; i < DarksynthAudio.TrackList.Length; i++)
            {
                var tr = DarksynthAudio.TrackList[i];
                MakeButton(b.transform, "Tr" + i, $"{tr.title}   ({tr.bpm} BPM)  —  {tr.subtitle}", new Vector2(24, -64 - i * 48), new Vector2(512, 40), Palette.SlateEdge, () => { DarksynthAudio.Instance?.PlayTrack(tr.id); _jbNow.text = "PLAYING: " + tr.title; });
            }
            _jbNow = MakeText(b.transform, "Now", "PLAYING: RAIN & CHROME", 12, Palette.SodiumAmber, new Vector2(24, -366), new Vector2(300, 24), TextAnchor.MiddleLeft, true);
            MakeButton(b.transform, "Slow", "SLOW-MO FILTER", new Vector2(290, -370), new Vector2(140, 34), Palette.SlateEdge, () => { if (DarksynthAudio.Instance != null) DarksynthAudio.Instance.ManualSlowFilter = !DarksynthAudio.Instance.ManualSlowFilter; });
            MakeButton(b.transform, "Close", "CLOSE", new Vector2(442, -370), new Vector2(94, 34), Palette.BloodCrimson, () => ToggleJukebox(false));
            _jbPanel.SetActive(false);
        }

        private void BuildTapesPanel(Transform root)
        {
            _tapesPanel = MakePanel(root, "Tapes", Vector2.zero, Vector2.one, Palette.WithAlpha(Palette.Abyss, 0.84f));
            var b = MakePanel(_tapesPanel.transform, "Box", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Palette.PanelBg);
            SetRect(b, Vector2.zero, new Vector2(640, 420), new Vector2(0.5f, 0.5f));
            MakeText(b.transform, "T", "ARCHIVE // TAPE SELECT", 14, Palette.RimCyan, new Vector2(24, -18), new Vector2(420, 26), TextAnchor.MiddleLeft, true);
            for (int i = 0; i < StoryData.TapeSelectIds.Length; i++)
            {
                string id = StoryData.TapeSelectIds[i];
                var f = StoryData.Flow[id];
                float x = 24 + (i % 2) * 300;
                float y = -66 - (i / 2) * 72;
                MakeButton(b.transform, "Tape" + i, $"{f.tapeLabel} — {f.title}", new Vector2(x, y), new Vector2(284, 56), Palette.SlateEdge, () => { _tapesPanel.SetActive(false); GameManager.Instance.LaunchFlow(id); });
            }
            MakeButton(b.transform, "Close", "CLOSE", new Vector2(510, -366), new Vector2(106, 36), Palette.BloodCrimson, () => _tapesPanel.SetActive(false));
            _tapesPanel.SetActive(false);
        }

        public void ToggleJukebox(bool on) => _jbPanel.SetActive(on);
        public void ShowVHS(string mode, string msg) { _vhsPanel.SetActive(true); _vhsMode.text = mode; _vhsMsg.text = msg; }
        public void HideVHS() => _vhsPanel.SetActive(false);

        public void OnStateChanged(GameState s)
        {
            _titlePanel.SetActive(s == GameState.Title);
            _hudPanel.SetActive(s == GameState.Playing || s == GameState.Paused);
            _dlgPanel.SetActive(s == GameState.Dialogue);
            _pausePanel.SetActive(s == GameState.Paused);
            _summaryPanel.SetActive(s == GameState.Summary);
            _endPanel.SetActive(s == GameState.Ending);
            if (s != GameState.Playing) _vhsPanel.SetActive(false);

            var gm = GameManager.Instance;
            if (s == GameState.Summary && gm.CurrentLevel != null)
            {
                _sumTape.text = gm.CurrentLevel.tape + " — CLEARED";
                _sumRank.text = gm.ComputeRank();
                _sumStats.text = $"TIME: {gm.RunTime:00.0}s   DEATHS: {gm.Deaths}\nDEFLECTS: {gm.Deflects}   STYLE: {gm.StyleHits}";
            }
            else if (s == GameState.Ending)
            {
                bool good = gm.EndingKind == "true";
                _endTag.text = good ? "TRUE ENDING // TAPE 05 COMPLETE" : "TRAGEDY ENDING // LOOP RESTORED";
                _endTitle.text = good ? "STOP RECORDING" : "OVERWRITE";
                _endBody.text = good
                    ? "You crush the final vial and burn the master reel. At Sector 9 station beneath a pale gold dawn, a small girl in a yellow raincoat picks up a folded paper crane and boards the outbound train."
                    : "The cold mercury blooms behind your eyes. Blood sinks back into the white marble. A fresh brown envelope slides under Door 4B: TAPE 06. \"Good boy, Hal.\"";
            }
        }

        private void Update()
        {
            var gm = GameManager.Instance;
            if (gm == null) return;
            _slowOverlay.color = Palette.WithAlpha(Palette.BloodCrimson, gm.SlowmoActive ? 0.22f : 0f);

            if (gm.State == GameState.Playing && gm.CurrentLevel != null)
            {
                _chronoFill.rectTransform.anchorMax = new Vector2(Mathf.Clamp01(gm.Chrono / 100f), 1f);
                _chronoPct.text = $"{Mathf.RoundToInt(gm.Chrono)}%";
                _tapeTxt.text = gm.CurrentLevel.tape;
                _roomTxt.text = gm.CurrentLevel.title;
                _timerTxt.text = $"{gm.RunTime:00.0}s";
                int alive = 0; EnemyAI2D boss = null;
                foreach (var e in gm.Enemies) if (e != null && e.Alive) { alive++; if (e.IsBoss) boss = e; }
                _hostileTxt.text = gm.CurrentLevel.hub ? "SAFE ZONE" : $"HOSTILES: {alive}";
                _goTxt.gameObject.SetActive(!gm.CurrentLevel.hub && !gm.CurrentLevel.bossRoom && alive == 0);
                _itemTxt.text = gm.Player != null && !string.IsNullOrEmpty(gm.Player.HeldItem) ? "[F] THROW: " + gm.Player.HeldItem.ToUpper() : "";
                bool nearHub = gm.CurrentLevel.hub && gm.Player != null && (Mathf.Abs(gm.Player.Center.x - 5.2f) < 1.2f || Mathf.Abs(gm.Player.Center.x - 12.8f) < 1.3f);
                _interactTxt.gameObject.SetActive(nearHub);
                if (nearHub) _interactTxt.text = gm.Player.Center.x < 9f ? "[E] CASSETTE DECK" : "[E] KNOCK ON UNIT 4A";
                _bossBar.SetActive(boss != null);
                if (boss != null)
                {
                    _bossName.text = boss.BossName; _bossTitle.text = boss.BossTitle;
                    for (int i = 0; i < 5; i++)
                    {
                        _bossPips[i].gameObject.SetActive(i < boss.MaxHp);
                        _bossPips[i].color = i < boss.Hp ? Palette.BloodCrimson : Palette.WithAlpha(Palette.PaperWhite, 0.14f);
                    }
                }
            }
            else if (gm.State == GameState.Dialogue && gm.ActiveNode != null)
            {
                var n = gm.ActiveNode;
                Color acc = StoryData.GetSpeakerAccent(n.speaker);
                _dlgBar.color = acc;
                _dlgSpeaker.text = n.speaker; _dlgSpeaker.color = acc;
                _dlgRole.text = StoryData.GetSpeakerRole(n.speaker);
                _dlgBody.text = gm.ActiveDialogueText;
                _dlgPortrait.sprite = RuntimeSprites.GetPortrait(n.speaker);
                bool showInt = gm.InterruptOpen && n.interruptChoice != null;
                _dlgIntHint.gameObject.SetActive(showInt);
                _dlgTimerFill.gameObject.SetActive(showInt);
                _dlgBtnInt.gameObject.SetActive(showInt);
                if (showInt)
                {
                    _dlgTimerFill.rectTransform.sizeDelta = new Vector2(750f * Mathf.Clamp01(gm.InterruptLeft / Mathf.Max(0.1f, n.interruptDuration)), 6f);
                    _dlgBtnInt.GetComponentInChildren<Text>().text = "[1] " + n.interruptChoice.label;
                }
                bool done = gm.ActiveDialogueText.Length >= n.text.Length;
                _dlgBtn1.gameObject.SetActive(done && !showInt && n.choices.Count > 0);
                _dlgBtn2.gameObject.SetActive(done && !showInt && n.choices.Count > 1);
                if (done && n.choices.Count > 0) _dlgC1.text = "[1] " + n.choices[0].label;
                if (done && n.choices.Count > 1) _dlgC2.text = "[2] " + n.choices[1].label;
            }
        }

        // ---------- UI FACTORY HELPERS ----------
        private GameObject MakePanel(Transform parent, string name, Vector2 aMin, Vector2 aMax, Color col)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = aMin; rt.anchorMax = aMax; rt.offsetMin = Vector2.zero; rt.offsetMax = Vector2.zero;
            var img = go.AddComponent<Image>(); img.color = col;
            return go;
        }

        private void SetRect(GameObject go, Vector2 pos, Vector2 size, Vector2 pivot, bool stretch = false)
        {
            var rt = go.GetComponent<RectTransform>();
            if (stretch) { rt.offsetMin = new Vector2(pos.x, pos.y); rt.offsetMax = new Vector2(size.x, pos.y + size.y); return; }
            rt.pivot = pivot; rt.anchoredPosition = pos; rt.sizeDelta = size;
        }

        private Text MakeText(Transform parent, string name, string str, int size, Color col, Vector2 pos, Vector2 wh, TextAnchor align, bool topLeft = false, bool center = false, bool right = false)
        {
            var go = new GameObject(name); go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            if (topLeft) { rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(0, 1); }
            else if (center) { rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(0.5f, 0.5f); }
            else if (right) { rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(1, 0.5f); }
            else { rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(0.5f, 0.5f); }
            rt.anchoredPosition = pos; rt.sizeDelta = wh;
            var t = go.AddComponent<Text>();
            t.font = _font; t.text = str; t.fontSize = size; t.color = col; t.alignment = align;
            t.raycastTarget = false;
            return t;
        }

        private Button MakeButton(Transform parent, string name, string label, Vector2 pos, Vector2 wh, Color bg, UnityEngine.Events.UnityAction onClick)
        {
            var go = new GameObject(name); go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(0, 1);
            rt.anchoredPosition = pos; rt.sizeDelta = wh;
            var img = go.AddComponent<Image>(); img.color = bg;
            var btn = go.AddComponent<Button>(); btn.targetGraphic = img; btn.onClick.AddListener(onClick);
            var t = MakeText(go.transform, "Lbl", label, 13, Palette.PaperWhite, Vector2.zero, wh, TextAnchor.MiddleCenter, false, true);
            t.fontStyle = FontStyle.Bold;
            return btn;
        }
    }
}
