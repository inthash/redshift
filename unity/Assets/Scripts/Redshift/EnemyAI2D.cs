// REDSHIFT // Smart Enemy AI & Multi-Phase Bosses: Grunt, Gunner, Shotgun, Shield, Sniper, Assassin, ROUX, DR. MERCER
using UnityEngine;

namespace Redshift
{
    public class EnemyAI2D : MonoBehaviour
    {
        public string Type;
        public Vector2 Pos;
        public Vector2 Vel;
        public int Dir = -1;
        public bool Alive = true;
        public bool Alerted;
        public bool IsBoss;
        public string BossName, BossTitle;
        public int Hp = 1, MaxHp = 1;
        public float StunTimer, AttackTelegraph, DashTimer;
        private static int _nextUid;
        private int _uid;

        private float _w = 0.42f, _h = 0.86f;
        private float _minX, _maxX;
        private float _aimTimer, _attackCd = 0.6f, _dashTelegraph, _invuln;
        private Vector2 _dashTarget, _dashVel;
        private int _bossCycle;
        private GameManager _gm;
        private LineRenderer _laser;
        private SpriteRenderer _alertSr, _glintSr;

        public Vector2 Center => Pos + new Vector2(0f, _h * 0.5f);
        public Rect Bounds => new Rect(Pos.x - _w * 0.5f, Pos.y, _w, _h);

        public void Init(EnemyDef def, GameManager gm)
        {
            _gm = gm;
            _uid = ++_nextUid;
            Type = def.type; Dir = def.dir;
            Pos = new Vector2(def.x, def.y);
            _minX = def.minX; _maxX = def.maxX;
            IsBoss = Type == "boss_roux" || Type == "boss_mercer";
            if (IsBoss)
            {
                _w = 0.54f; _h = 1.05f; Alerted = true;
                MaxHp = Hp = Type == "boss_roux" ? 4 : 5;
                BossName = Type == "boss_roux" ? "ROUX" : "DR. MERCER";
                BossTitle = Type == "boss_roux" ? "PROJECT CLEANER // SL-09" : "THE ARCHIVIST // DIRECTOR";
            }

            Color body = Type == "boss_mercer" ? Palette.ClinicIvory : Type == "boss_roux" ? Palette.Hex("#180912") :
                         Type == "assassin" ? Palette.BloodDark : Type == "shield" ? Palette.Hex("#1D2730") : Palette.SlateWall;
            Color trim = Type == "boss_mercer" ? Palette.ClinicRed : Type == "boss_roux" ? Palette.BloodCrimson :
                         Type == "sniper" ? Palette.OrchidViolet : Type == "shield" ? Palette.FreezerBlue :
                         Type == "shotgun" ? Palette.Hex("#FF5229") : Palette.SodiumAmber;

            // Grounded shadow + crisp rim outline border so every enemy archetype pops immediately!
            var shadow = _gm.MakeRect("Shadow", 0, 0, 0.74f, 0.14f, Palette.WithAlpha(Palette.Abyss, 0.52f), 4, RuntimeSprites.Circle);
            shadow.transform.SetParent(transform, false); shadow.transform.localPosition = new Vector3(0, 0.02f, 0);

            var outline = _gm.MakeRect("Outline", 0, 0, _w * 1.32f, _h * 0.84f, trim, 4);
            outline.transform.SetParent(transform, false); outline.transform.localPosition = new Vector3(0, _h * 0.46f, 0);
            var b = _gm.MakeRect("Body", 0, 0, _w * 1.20f, _h * 0.79f, body, 5);
            b.transform.SetParent(transform, false); b.transform.localPosition = new Vector3(0, _h * 0.46f, 0);
            var t = _gm.MakeRect("Trim", 0, 0, _w * 1.15f, 0.12f, trim, 6);
            t.transform.SetParent(transform, false); t.transform.localPosition = new Vector3(0, _h * 0.78f, 0);
            var h = _gm.MakeRect("Head", 0, 0, 0.38f, 0.38f, Type == "boss_roux" ? Palette.PaperWhite : Type == "boss_mercer" ? Palette.Hex("#EBD0BD") : Palette.Hex("#E2C0AA"), 6, RuntimeSprites.Circle);
            h.transform.SetParent(transform, false); h.transform.localPosition = new Vector3(0, _h * 0.98f, 0);
            var visor = _gm.MakeRect("Visor", 0, 0, 0.30f, 0.09f, Type == "boss_mercer" ? Palette.SodiumAmber : trim, 7);
            visor.transform.SetParent(transform, false); visor.transform.localPosition = new Vector3(Dir * 0.05f, _h * 0.98f, 0);
            if (Type == "shield")
            {
                var sh = _gm.MakeRect("RiotShield", 0, 0, 0.16f, 0.92f, Palette.FreezerBlue, 7);
                sh.transform.SetParent(transform, false); sh.transform.localPosition = new Vector3(Dir * 0.36f, 0.48f, 0);
            }
            else if (Type == "gunner" || Type == "shotgun" || Type == "sniper")
            {
                float gw = Type == "sniper" ? 0.92f : Type == "shotgun" ? 0.62f : 0.42f;
                var gun = _gm.MakeRect("Weapon", 0, 0, gw, Type == "shotgun" ? 0.13f : 0.08f, Palette.PaperWhite, 7);
                gun.transform.SetParent(transform, false); gun.transform.localPosition = new Vector3(Dir * (0.28f + gw * 0.3f), _h * 0.56f, 0);
            }
            else
            {
                var blade = _gm.MakeRect("Blade", 0, 0, 0.78f, 0.06f, IsBoss ? Palette.BloodCrimson : Palette.PaperWhite, 7);
                blade.transform.SetParent(transform, false); blade.transform.localPosition = new Vector3(Dir * 0.48f, _h * 0.52f, 0);
            }

            var al = _gm.MakeRect("Alert", 0, 0, 0.14f, 0.34f, Palette.BloodCrimson, 9);
            al.transform.SetParent(transform, false); al.transform.localPosition = new Vector3(0, _h + 0.3f, 0);
            _alertSr = al.GetComponent<SpriteRenderer>(); _alertSr.enabled = false;

            var gl = _gm.MakeRect("Glint", 0, 0, 0.35f, 0.35f, Palette.SodiumAmber, 9, RuntimeSprites.SoftGlow);
            gl.transform.SetParent(transform, false); gl.transform.localPosition = new Vector3(0, _h * 0.6f, 0);
            _glintSr = gl.GetComponent<SpriteRenderer>(); _glintSr.enabled = false;

            var lgo = new GameObject("LaserSight"); lgo.transform.SetParent(transform, false);
            _laser = lgo.AddComponent<LineRenderer>();
            _laser.positionCount = 2; _laser.startWidth = 0.035f; _laser.endWidth = 0.025f;
            _laser.material = new Material(Shader.Find("Sprites/Default"));
            _laser.startColor = Palette.BloodCrimson; _laser.endColor = Palette.BloodCrimson;
            _laser.sortingOrder = 4; _laser.enabled = false;

            transform.position = Pos;
        }

        public void Alert() { Alerted = true; DarksynthAudio.Instance?.PlaySfx("alert"); if (_alertSr != null) _alertSr.enabled = true; }

        public void TakeHit(Vector2 hitDir, string label)
        {
            if (!Alive || _invuln > 0f) return;
            Hp--;
            _gm.StampBlood(Center, hitDir, IsBoss ? 22 : 14);
            _gm.SpawnParticles(Center, Palette.BloodCrimson, 16, 7f, 0.45f);
            _gm.Chrono = Mathf.Min(100f, _gm.Chrono + (IsBoss ? 28f : 18f));
            DarksynthAudio.Instance?.PlaySfx("kill");

            if (Hp > 0)
            {
                _invuln = 0.72f; StunTimer = 0.6f;
                Vel = hitDir * 4.5f + Vector2.up * 2.5f;
                _gm.Hitstop(0.09f); _gm.AddShake(0.28f);
                _gm.SpawnFloatingText(Center + Vector2.up * 0.8f, $"{label} ({Hp}/{MaxHp})", Palette.SodiumAmber);
                return;
            }
            Alive = false;
            _gm.ComboCount++; _gm.ComboTimer = 2.6f;
            _gm.Hitstop(IsBoss ? 0.20f : 0.058f);
            _gm.AddShake(IsBoss ? 0.42f : 0.18f);
            _gm.ZoomPunch(IsBoss ? 0.42f : 0.22f);
            _gm.DisturbLamps(Center, hitDir.x * 2.5f);
            _gm.SpawnCorpse(Center, hitDir, Type);
            _gm.SpawnSlashLine(Center, Mathf.Atan2(hitDir.y, hitDir.x) * Mathf.Rad2Deg, Palette.PaperWhite);
            _gm.SpawnRing(Center, Palette.BloodCrimson, 6.5f);
            if (_gm.ComboCount >= 2) _gm.SpawnFloatingText(Center + Vector2.up * 1.15f, $"CHAIN x{_gm.ComboCount}!", Palette.SodiumAmber);
            _gm.AlertNearby(Center, 5.5f);
            if (!string.IsNullOrEmpty(label) && label != "STRIKE")
                _gm.SpawnFloatingText(Center + Vector2.up * 0.7f, label, Palette.SodiumAmber);
            gameObject.SetActive(false);
        }

        private void Update()
        {
            if (!Alive || _gm == null || _gm.State != GameState.Playing || _gm.Rewinding || _gm.Player == null) return;
            float dt = Time.deltaTime;
            _invuln -= dt; _attackCd -= dt;
            Vector2 pPos = _gm.Player.Center;
            float dist = Vector2.Distance(Center, pPos);
            _laser.enabled = false;
            _glintSr.enabled = AttackTelegraph > 0f || (_aimTimer > 0f && _aimTimer < 0.18f);

            if (StunTimer > 0f) { StunTimer -= dt; Vel.x = Mathf.MoveTowards(Vel.x, 0, 14f * dt); StepPhysics(dt); return; }

            if (!Alerted && dist < (Type == "sniper" ? 14f : 7.5f) && (Mathf.Sign(pPos.x - Center.x) == Dir || dist < 2.1f))
                Alert();

            if (!Alerted)
            {
                Vel.x = Dir * 1.15f;
                if (Pos.x <= _minX) Dir = 1;
                if (Pos.x >= _maxX) Dir = -1;
                StepPhysics(dt);
                return;
            }

            Dir = pPos.x >= Center.x ? 1 : -1;
            if (_alertSr != null && dist > 3f) _alertSr.enabled = false;

            if (IsBoss) UpdateBoss(dt, pPos, dist);
            else if (Type == "gunner" || Type == "shotgun" || Type == "sniper")
            {
                Vel.x = 0;
                if (_aimTimer > 0f)
                {
                    _aimTimer -= dt;
                    _laser.enabled = true;
                    _laser.SetPosition(0, Center); _laser.SetPosition(1, pPos);
                    Color lc = _aimTimer < 0.18f ? Palette.PureWhite : Palette.BloodCrimson;
                    _laser.startColor = lc; _laser.endColor = lc;
                    if (_aimTimer <= 0f) { FireWeapon(pPos); _attackCd = Type == "sniper" ? 1.75f : Type == "shotgun" ? 1.45f : 1.05f; }
                }
                else if (_attackCd <= 0f) _aimTimer = Type == "sniper" ? 0.85f : Type == "shotgun" ? 0.7f : 0.55f;
            }
            else if (Type == "assassin")
            {
                if (DashTimer > 0f)
                {
                    DashTimer -= dt; Vel = _dashVel;
                    if (!_gm.Player.IsRolling && Bounds.Overlaps(_gm.Player.Bounds)) _gm.KillPlayer("BLADE");
                }
                else if (_dashTelegraph > 0f)
                {
                    _dashTelegraph -= dt; Vel.x = 0;
                    _laser.enabled = true; _laser.SetPosition(0, Center); _laser.SetPosition(1, _dashTarget);
                    if (_dashTelegraph <= 0f) { _dashVel = (_dashTarget - Center).normalized * 12f; DashTimer = 0.22f; AttackTelegraph = 0.22f; _attackCd = 1.55f; DarksynthAudio.Instance?.PlaySfx("slash"); }
                }
                else if (_attackCd <= 0f && dist < 5.5f) { _dashTelegraph = 0.4f; _dashTarget = pPos; }
                else Vel.x = Dir * 2.4f;
            }
            else
            {
                if (AttackTelegraph > 0f)
                {
                    AttackTelegraph -= dt; Vel.x = Dir * 1.4f;
                    if (AttackTelegraph <= 0f) { if (dist < 1.05f && !_gm.Player.IsRolling) _gm.KillPlayer("MELEE"); _attackCd = 0.9f; }
                }
                else if (dist < 0.95f && _attackCd <= 0f) AttackTelegraph = 0.28f;
                else Vel.x = Dir * (Type == "shield" ? 1.5f : 2.8f);
            }

            StepPhysics(dt);
        }

        private void UpdateBoss(float dt, Vector2 pPos, float dist)
        {
            if (DashTimer > 0f)
            {
                DashTimer -= dt; Vel = _dashVel;
                if (!_gm.Player.IsRolling && Bounds.Overlaps(_gm.Player.Bounds)) _gm.KillPlayer(BossName);
                StepPhysics(dt); return;
            }
            if (_dashTelegraph > 0f)
            {
                _dashTelegraph -= dt; Vel.x = 0;
                _laser.enabled = true; _laser.SetPosition(0, Center); _laser.SetPosition(1, _dashTarget);
                if (_dashTelegraph <= 0f) { _dashVel = (_dashTarget - Center).normalized * 13.5f; DashTimer = 0.24f; AttackTelegraph = 0.24f; DarksynthAudio.Instance?.PlaySfx("slash"); }
                StepPhysics(dt); return;
            }

            Vel.x = Mathf.Lerp(Vel.x, Dir * 1.9f, dt * 4f);
            if (_attackCd <= 0f)
            {
                _bossCycle = (_bossCycle + 1) % 3;
                if (_bossCycle != 0)
                {
                    _dashTelegraph = 0.44f; _dashTarget = pPos; _attackCd = 1.55f;
                }
                else
                {
                    // Deflectable blade/SL-09 dart fan!
                    Vector2 baseDir = (pPos - Center).normalized;
                    float baseAng = Mathf.Atan2(baseDir.y, baseDir.x);
                    int n = Type == "boss_mercer" ? 4 : 3;
                    for (int i = 0; i < n; i++)
                    {
                        float off = (i - (n - 1) * 0.5f) * 0.16f;
                        Vector2 d = new Vector2(Mathf.Cos(baseAng + off), Mathf.Sin(baseAng + off));
                        _gm.FireBullet(Center, d * 8.6f, Type == "boss_mercer" ? Palette.SodiumAmber : Palette.BloodCrimson, _uid);
                    }
                    DarksynthAudio.Instance?.PlaySfx(Type == "boss_mercer" ? "gun" : "throw");
                    Vel.y = 6.2f;
                    _attackCd = 1.5f;
                }
            }
            StepPhysics(dt);
        }

        private void FireWeapon(Vector2 pPos)
        {
            Vector2 dir = (pPos - Center).normalized;
            _gm.SpawnShellCasing(Center, Mathf.Sign(dir.x), Type == "shotgun");
            if (Type == "shotgun")
            {
                DarksynthAudio.Instance?.PlaySfx("shotgun");
                float b = Mathf.Atan2(dir.y, dir.x);
                for (int i = -2; i <= 2; i++)
                    _gm.FireBullet(Center, new Vector2(Mathf.Cos(b + i * 0.08f), Mathf.Sin(b + i * 0.08f)) * 8.2f, Palette.Hex("#FF9642"), _uid);
            }
            else if (Type == "sniper")
            {
                DarksynthAudio.Instance?.PlaySfx("sniper");
                _gm.FireBullet(Center, dir * 14.5f, Palette.BloodCrimson, _uid);
            }
            else
            {
                DarksynthAudio.Instance?.PlaySfx("gun");
                _gm.FireBullet(Center, dir * 9.5f, Palette.SodiumAmber, _uid);
            }
            _gm.AlertNearby(Center, 8f);
        }

        private void StepPhysics(float dt)
        {
            Vel.y -= 28f * dt;
            Pos.x += Vel.x * dt;
            Pos.x = Mathf.Clamp(Pos.x, 0.65f, 15.35f);
            float prevY = Pos.y;
            Pos.y += Vel.y * dt;
            foreach (var s in _gm.Solids)
            {
                if (s.oneWay)
                {
                    if (Vel.y <= 0 && Pos.x > s.rect.xMin && Pos.x < s.rect.xMax && prevY >= s.rect.yMax - 0.12f && Pos.y <= s.rect.yMax)
                    { Pos.y = s.rect.yMax; Vel.y = 0; }
                }
                else if (Bounds.Overlaps(s.rect) && Vel.y < 0) { Pos.y = s.rect.yMax; Vel.y = 0; }
            }
            transform.position = Pos;
        }
    }
}
