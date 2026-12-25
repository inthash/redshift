// REDSHIFT // Kai Player Controller: Tight 2D Physics, Katana Lunge, Bullet Deflect, Parry, Scarf & Throwables
using UnityEngine;

namespace Redshift
{
    public class PlayerController2D : MonoBehaviour
    {
        public Vector2 Pos; // bottom-center position in world units
        public Vector2 Vel;
        public int Facing = 1;
        public string HeldItem;
        public bool IsRolling => _rollTimer > 0f;
        public Vector2 Center => Pos + new Vector2(0f, H * 0.5f);
        public Rect Bounds => new Rect(Pos.x - W * 0.5f, Pos.y, W, H);

        private const float W = 0.38f;
        private const float H = 0.86f;
        private const float GRAVITY = -29f;
        private const float RUN_SPD = 5.4f;
        private const float JUMP_VEL = 10.6f;

        private GameManager _gm;
        private SpriteRenderer _bodySr, _eyeSr;
        private Transform _bladePivot;
        private LineRenderer _scarf;
        private Vector3[] _scarfPts = new Vector3[7];
        private bool _onGround;
        private int _onWall;
        private float _coyote, _jumpBuf, _wallCoyote;
        private int _wallCoyoteDir;
        private float _rollTimer, _rollCd, _slashTimer, _slashCd, _slashAngle, _dropTimer;

        public void Init(Vector2 spawnBottomLeft, GameManager gm)
        {
            _gm = gm;
            Pos = new Vector2(spawnBottomLeft.x + W * 0.5f, spawnBottomLeft.y);
            transform.position = Pos;

            // Grounded contact shadow + subtle hero spotlight ring for instant readability!
            var shadow = _gm.MakeRect("KaiShadow", 0, 0, 0.72f, 0.14f, Palette.WithAlpha(Palette.Abyss, 0.55f), 4, RuntimeSprites.Circle);
            shadow.transform.SetParent(transform, false);
            shadow.transform.localPosition = new Vector3(0, 0.02f, 0);
            var aura = _gm.MakeRect("KaiAura", 0, 0, 2.2f, 2.2f, Palette.WithAlpha(Palette.RimCyan, 0.16f), 4, RuntimeSprites.SoftGlow);
            aura.transform.SetParent(transform, false);
            aura.transform.localPosition = new Vector3(0, H * 0.6f, 0);

            var bodyRim = _gm.MakeRect("KaiRim", 0, 0, W * 1.38f, H * 0.88f, Palette.RimCyan, 5);
            bodyRim.transform.SetParent(transform, false);
            bodyRim.transform.localPosition = new Vector3(0, H * 0.44f, 0);

            var body = _gm.MakeRect("KaiBody", 0, 0, W * 1.24f, H * 0.84f, Palette.Hex("#181E30"), 6);
            body.transform.SetParent(transform, false);
            body.transform.localPosition = new Vector3(0, H * 0.44f, 0);
            _bodySr = body.GetComponent<SpriteRenderer>();

            var scarfKnot = _gm.MakeRect("ScarfKnot", 0, 0, W * 1.3f, 0.14f, Palette.BloodCrimson, 7);
            scarfKnot.transform.SetParent(transform, false);
            scarfKnot.transform.localPosition = new Vector3(0, H * 0.78f, 0);

            var head = _gm.MakeRect("KaiHead", 0, 0, 0.38f, 0.36f, Palette.Hex("#181E30"), 7, RuntimeSprites.Circle);
            head.transform.SetParent(transform, false);
            head.transform.localPosition = new Vector3(0, H * 0.96f, 0);

            var eye = _gm.MakeRect("KaiEye", 0, 0, 0.15f, 0.06f, Palette.RimCyan, 8);
            eye.transform.SetParent(transform, false);
            eye.transform.localPosition = new Vector3(0.10f, H * 0.96f, 0);
            _eyeSr = eye.GetComponent<SpriteRenderer>();

            _bladePivot = new GameObject("Blade").transform;
            _bladePivot.SetParent(transform, false);
            _bladePivot.localPosition = new Vector3(0, H * 0.50f, 0);
            var tsuba = _gm.MakeRect("Guard", 0, 0, 0.06f, 0.22f, Palette.SodiumAmber, 8);
            tsuba.transform.SetParent(_bladePivot, false);
            tsuba.transform.localPosition = new Vector3(0.08f, 0, 0);
            var blade = _gm.MakeRect("Katana", 0, 0, 1.05f, 0.065f, Palette.PureWhite, 8);
            blade.transform.SetParent(_bladePivot, false);
            blade.transform.localPosition = new Vector3(0.60f, 0, 0);

            // Flowing crimson scarf LineRenderer
            var scGo = new GameObject("CrimsonScarf");
            scGo.transform.SetParent(transform, false);
            _scarf = scGo.AddComponent<LineRenderer>();
            _scarf.positionCount = _scarfPts.Length;
            _scarf.startWidth = 0.13f; _scarf.endWidth = 0.02f;
            _scarf.material = new Material(Shader.Find("Sprites/Default"));
            _scarf.startColor = Palette.BloodCrimson; _scarf.endColor = Palette.BloodDark;
            _scarf.sortingOrder = 5;
            for (int i = 0; i < _scarfPts.Length; i++) _scarfPts[i] = Pos + new Vector2(-i * 0.12f, H * 0.72f);
        }

        private void Update()
        {
            if (_gm == null || _gm.State != GameState.Playing || _gm.Rewinding) return;
            float dt = Time.deltaTime;
            _rollCd -= dt; _slashCd -= dt; _slashTimer -= dt; _dropTimer -= dt;
            _coyote -= dt; _jumpBuf -= dt; _wallCoyote -= dt;

            float move = RedshiftInput.MoveX;
            if (move != 0 && _rollTimer <= 0) Facing = move > 0 ? 1 : -1;
            if (RedshiftInput.JumpDown) _jumpBuf = 0.13f;

            // Dodge roll with i-frames
            if (!_gm.CurrentLevel.hub && RedshiftInput.RollDown && _rollCd <= 0 && _rollTimer <= 0 && Mathf.Abs(move) > 0.1f)
            {
                _rollTimer = 0.25f; _rollCd = 0.34f;
                Vel.x = Facing * 8.4f;
                DarksynthAudio.Instance?.PlaySfx("roll");
                _gm.SpawnParticles(Pos, Palette.SodiumAmber, 5, 3f, 0.25f);
            }
            if (!_gm.CurrentLevel.hub && RedshiftInput.DropHeld && _onGround && move == 0)
            {
                _dropTimer = 0.24f; _onGround = false; Pos.y -= 0.08f;
            }

            if (!_gm.CurrentLevel.hub && RedshiftInput.SlashDown && _slashCd <= 0) PerformSlash();
            if (!_gm.CurrentLevel.hub && RedshiftInput.ThrowDown) PickupOrThrow();

            if (_rollTimer > 0) _rollTimer -= dt;
            else
            {
                float targetVx = move * RUN_SPD;
                Vel.x = Mathf.MoveTowards(Vel.x, targetVx, (move != 0 ? 48f : 42f) * dt);
            }

            Vel.y += GRAVITY * dt;
            if (_onWall != 0 && Vel.y < -2.4f && Mathf.Sign(move) == _onWall) Vel.y = -2.4f;

            if (_jumpBuf > 0f)
            {
                if (_coyote > 0f) { _jumpBuf = 0; _coyote = 0; _onGround = false; Vel.y = JUMP_VEL; DarksynthAudio.Instance?.PlaySfx("jump"); }
                else if (_wallCoyote > 0f) { _jumpBuf = 0; _wallCoyote = 0; Vel.x = -_wallCoyoteDir * 6.5f; Vel.y = JUMP_VEL * 0.96f; Facing = -_wallCoyoteDir; DarksynthAudio.Instance?.PlaySfx("jump"); }
            }
            if (!RedshiftInput.JumpHeld && Vel.y > 4.2f && _slashTimer <= 0) Vel.y *= 0.88f;

            MoveAndCollide(dt);
            CheckLasers();
            UpdateVisuals(dt);
        }

        private void PerformSlash()
        {
            Vector2 mw = RedshiftInput.MouseWorld(_gm.MainCam);
            Vector2 dir = (mw - Center);
            if (dir.magnitude < 0.1f) dir = new Vector2(Facing, 0);
            dir.Normalize();
            _slashAngle = Mathf.Atan2(dir.y, dir.x) * Mathf.Rad2Deg;
            Facing = dir.x >= 0 ? 1 : -1;
            _slashTimer = 0.14f; _slashCd = 0.19f; _rollTimer = 0f;
            Vel = dir * 8.6f + Vector2.up * 2.2f;
            _gm.DisturbLamps(Center, dir.x * 2.5f);
            _gm.SpawnSlashLine(Center, _slashAngle, _gm.SlowmoActive ? Palette.BloodCrimson : Palette.RimCyan);
            DarksynthAudio.Instance?.PlaySfx("slash");

            // Crescent arc FX
            var arc = _gm.MakeRect("SlashArc", Center.x - 0.85f, Center.y - 0.85f, 1.7f, 1.7f, _gm.SlowmoActive ? Palette.BloodCrimson : Palette.RimCyan, 14, RuntimeSprites.SlashArc);
            arc.transform.rotation = Quaternion.Euler(0, 0, _slashAngle);
            Destroy(arc, 0.16f);

            // 1. Deflect bullets generously!
            for (int i = _gm.Bullets.Count - 1; i >= 0; i--)
            {
                var b = _gm.Bullets[i];
                if (b == null || b.Deflected) continue;
                if (Vector2.Distance(Center, b.transform.position) <= 1.75f)
                {
                    _gm.Deflects++; _gm.Chrono = Mathf.Min(100f, _gm.Chrono + 16f);
                    _gm.Hitstop(0.068f); _gm.AddShake(0.20f);
                    Vector2 aimDir = -b.Vel.normalized;
                    float bestD = 9f;
                    foreach (var e in _gm.Enemies)
                    {
                        if (e != null && e.Alive)
                        {
                            float d = Vector2.Distance(b.transform.position, e.Center);
                            if (d < bestD) { bestD = d; aimDir = (e.Center - (Vector2)b.transform.position).normalized; }
                        }
                    }
                    b.Deflect(aimDir, 15f);
                    DarksynthAudio.Instance?.PlaySfx("deflect");
                    _gm.SpawnParticles(b.transform.position, Palette.RimCyan, 14, 7f, 0.35f);
                    _gm.SpawnFloatingText(Center + Vector2.up * 0.7f, "DEFLECT!", Palette.RimCyan);
                }
            }

            // 2. Doors, Glass, Barrels
            foreach (var d in _gm.Doors)
                if (!d.broken && Vector2.Distance(Center, d.rect.center) < 1.35f) SlamDoor(d);
            foreach (var g in _gm.GlassPanes)
                if (!g.broken && Vector2.Distance(Center, g.rect.center) < 1.5f) { g.broken = true; g.go.SetActive(false); _gm.SpawnGlassShards(g.rect.center, dir.x >= 0 ? 1f : -1f); }
            foreach (var cr in _gm.Crates)
                if (cr.Alive && Vector2.Distance(Center, cr.Bounds.center) < 1.45f) cr.Smash(dir.x >= 0 ? 1f : -1f);
            foreach (var br in _gm.Barrels)
                if (br.alive && Vector2.Distance(Center, br.pos) < 1.45f) ExplodeBarrel(br);

            // 3. Enemies & Parry Clash
            foreach (var e in _gm.Enemies)
            {
                if (e == null || !e.Alive) continue;
                float d = Vector2.Distance(Center, e.Center);
                if (d > 1.55f) continue;
                if (e.Type == "shield" && e.StunTimer <= 0f && Mathf.Sign(Center.x - e.Center.x) == e.Dir)
                {
                    _gm.Hitstop(0.05f); _gm.AddShake(0.14f); Vel.x = -Mathf.Sign(e.Center.x - Center.x) * 4.5f;
                    DarksynthAudio.Instance?.PlaySfx("clash");
                    _gm.SpawnFloatingText(e.Center + Vector2.up * 0.7f, "ROLL BEHIND!", Palette.FreezerBlue);
                    continue;
                }
                if (e.AttackTelegraph > 0f || e.DashTimer > 0f)
                {
                    _gm.StyleHits++; e.StunTimer = e.IsBoss ? 1.15f : 1.5f;
                    _gm.Hitstop(0.095f); _gm.AddShake(0.24f);
                    DarksynthAudio.Instance?.PlaySfx("clash");
                    _gm.SpawnParticles((Center + e.Center) * 0.5f, Palette.SodiumAmber, 16, 7f, 0.35f);
                    e.TakeHit(dir, "PARRY!");
                }
                else e.TakeHit(dir, "STRIKE");
            }
        }

        private void PickupOrThrow()
        {
            if (!string.IsNullOrEmpty(HeldItem))
            {
                Vector2 dir = (RedshiftInput.MouseWorld(_gm.MainCam) - Center).normalized;
                var go = new GameObject("Thrown_" + HeldItem);
                go.transform.SetParent(_gm.WorldRoot);
                go.transform.position = Center;
                var pr = go.AddComponent<ThrownProj2D>();
                pr.Init(dir * 13.5f, HeldItem == "vial" ? Palette.RimCyan : Palette.SodiumAmber, _gm);
                HeldItem = null;
                DarksynthAudio.Instance?.PlaySfx("throw");
                return;
            }
            foreach (var pr in _gm.Props)
            {
                if (!pr.taken && Vector2.Distance(Center, pr.pos) < 1.15f)
                {
                    pr.taken = true; pr.go.SetActive(false); HeldItem = pr.type;
                    DarksynthAudio.Instance?.PlaySfx("pickup");
                    _gm.SpawnFloatingText(Center + Vector2.up * 0.7f, pr.type.ToUpper(), Palette.SodiumAmber);
                    return;
                }
            }
        }

        private void SlamDoor(DoorProp d)
        {
            d.broken = true; d.go.SetActive(false);
            DarksynthAudio.Instance?.PlaySfx("door");
            _gm.AddShake(0.20f);
            _gm.DisturbLamps(d.rect.center, Facing * 2.2f);
            _gm.SpawnFlyingDoor(d.rect.center, Facing);
            _gm.SpawnParticles(d.rect.center, Palette.WoodDoor, 12, 6f, 0.45f);
            _gm.AlertNearby(d.rect.center, 7f);
        }

        public void ExplodeBarrel(ExplosiveBarrel br)
        {
            if (!br.alive) return;
            br.alive = false; br.go.SetActive(false);
            DarksynthAudio.Instance?.PlaySfx("explosion");
            _gm.Hitstop(0.065f); _gm.AddShake(0.38f);
            _gm.SpawnParticles(br.pos, Palette.SodiumAmber, 24, 9f, 0.65f);
            _gm.SpawnParticles(br.pos, Palette.BloodCrimson, 16, 7f, 0.55f);
            _gm.AlertNearby(br.pos, 12f);
            foreach (var other in _gm.Barrels) if (other.alive && Vector2.Distance(br.pos, other.pos) < 2.6f) ExplodeBarrel(other);
            foreach (var e in _gm.Enemies) if (e != null && e.Alive && Vector2.Distance(br.pos, e.Center) < 2.8f) { _gm.StyleHits++; e.TakeHit((e.Center - br.pos).normalized, "BLAST"); }
        }

        private void MoveAndCollide(float dt)
        {
            Pos.x += Vel.x * dt; _onWall = 0;
            foreach (var d in _gm.Doors)
                if (!d.broken && Bounds.Overlaps(d.rect) && (Mathf.Abs(Vel.x) > 1.5f || _rollTimer > 0)) SlamDoor(d);
            foreach (var g in _gm.GlassPanes)
                if (!g.broken && Bounds.Overlaps(g.rect)) { g.broken = true; g.go.SetActive(false); DarksynthAudio.Instance?.PlaySfx("glass"); _gm.SpawnParticles(g.rect.center, Palette.FreezerBlue, 12, 6f, 0.4f); }

            foreach (var s in _gm.Solids)
            {
                if (s.oneWay) continue;
                if (Bounds.Overlaps(s.rect))
                {
                    if (Vel.x > 0) { Pos.x = s.rect.xMin - W * 0.5f; _onWall = 1; _wallCoyote = 0.12f; _wallCoyoteDir = 1; }
                    else if (Vel.x < 0) { Pos.x = s.rect.xMax + W * 0.5f; _onWall = -1; _wallCoyote = 0.12f; _wallCoyoteDir = -1; }
                    Vel.x = 0;
                }
            }

            float prevY = Pos.y;
            Pos.y += Vel.y * dt; _onGround = false;
            foreach (var s in _gm.Solids)
            {
                if (s.oneWay)
                {
                    if (Vel.y <= 0 && _dropTimer <= 0 && Pos.x + W * 0.5f > s.rect.xMin && Pos.x - W * 0.5f < s.rect.xMax && prevY >= s.rect.yMax - 0.12f && Pos.y <= s.rect.yMax)
                    { Pos.y = s.rect.yMax; Vel.y = 0; _onGround = true; _coyote = 0.12f; }
                }
                else if (Bounds.Overlaps(s.rect))
                {
                    if (Vel.y < 0) { Pos.y = s.rect.yMax; Vel.y = 0; _onGround = true; _coyote = 0.12f; }
                    else if (Vel.y > 0) { Pos.y = s.rect.yMin - H; Vel.y = 0; }
                }
            }
            if (Pos.y < -1f) _gm.KillPlayer("FALL");
        }

        private void CheckLasers()
        {
            if (_rollTimer > 0f || _gm.CurrentLevel.hub) return;
            foreach (var l in _gm.Lasers) if (l.active && Bounds.Overlaps(l.rect)) { _gm.KillPlayer("LASER"); return; }
        }

        private void UpdateVisuals(float dt)
        {
            transform.position = Pos;
            _bodySr.color = _rollTimer > 0 ? Palette.SodiumAmber : Palette.Abyss;
            _eyeSr.transform.localPosition = new Vector3(Facing * 0.09f, H * 0.86f, 0);
            _bladePivot.rotation = Quaternion.Euler(0, 0, _slashTimer > 0 ? _slashAngle : (Facing > 0 ? -24 : 204));

            // Flowing crimson scarf Verlet update
            _scarfPts[0] = Pos + new Vector2(-Facing * 0.08f, H * 0.72f);
            for (int i = 1; i < _scarfPts.Length; i++)
            {
                _scarfPts[i] += new Vector3((-Facing * 1.6f - Vel.x * 0.25f) * dt, (-0.8f + Mathf.Sin(Time.time * 10f + i) * 0.8f) * dt, 0);
                Vector3 d = _scarfPts[i] - _scarfPts[i - 1];
                if (d.magnitude > 0.15f) _scarfPts[i] = _scarfPts[i - 1] + d.normalized * 0.15f;
            }
            _scarf.SetPositions(_scarfPts);
        }
    }
}
