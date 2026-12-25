// REDSHIFT // v2.0 Unity 2D Physics Debris, Tumbling Corpses, Flying Doors, Shell Casings, Shards & Pendulum Lamps
using UnityEngine;

namespace Redshift
{
    // Real physics body with gravity, floor/wall bounce restitution, spin damping & persistent blood smear!
    public class PhysicsDebris2D : MonoBehaviour
    {
        public Vector2 Vel;
        public float AngVel;
        public float Gravity = -24f;
        public float Restitution = 0.38f;
        public float Friction = 0.72f;
        public bool LeaveBloodSmear;
        public bool KillsEnemies;
        public bool Settled;
        public float Life = -1f; // -1 = persistent corpse/casing!

        private GameManager _gm;
        private float _halfH = 0.1f;

        public void Init(Vector2 vel, float angVel, float halfH, GameManager gm, bool smear = false, bool killsEnemies = false, float life = -1f)
        {
            Vel = vel; AngVel = angVel; _halfH = halfH; _gm = gm;
            LeaveBloodSmear = smear; KillsEnemies = killsEnemies; Life = life;
        }

        private void Update()
        {
            if (_gm == null || _gm.State != GameState.Playing || _gm.Rewinding) return;
            float dt = Time.deltaTime;
            if (Life > 0f) { Life -= dt; if (Life <= 0f) { Destroy(gameObject); return; } }
            if (Settled) return;

            Vel.y += Gravity * dt;
            Vector2 p = (Vector2)transform.position + Vel * dt;
            transform.Rotate(0, 0, AngVel * dt);

            // Bowling door slab hits glass, barrels & enemies!
            if (KillsEnemies)
            {
                foreach (var g in _gm.GlassPanes)
                    if (!g.broken && Vector2.Distance(p, g.rect.center) < 0.75f)
                    { g.broken = true; g.go.SetActive(false); _gm.SpawnGlassShards(g.rect.center, Mathf.Sign(Vel.x)); }
                foreach (var br in _gm.Barrels)
                    if (br.alive && Vector2.Distance(p, br.pos) < 0.75f) _gm.Player.ExplodeBarrel(br);
                foreach (var e in _gm.Enemies)
                    if (e != null && e.Alive && Vector2.Distance(p, e.Center) < 0.72f)
                    { _gm.StyleHits++; e.TakeHit(Vel.normalized, "DOOR BOWL!"); }
            }

            // Room bounds bounce
            if (p.x < 0.45f) { p.x = 0.45f; Vel.x = Mathf.Abs(Vel.x) * 0.45f; AngVel *= -0.6f; }
            if (p.x > 15.55f) { p.x = 15.55f; Vel.x = -Mathf.Abs(Vel.x) * 0.45f; AngVel *= -0.6f; }

            // Floor & catwalk restitution bounce + sliding friction
            float floorY = LevelDefinitions.FLOOR_Y + _halfH;
            if (p.y <= floorY)
            {
                p.y = floorY;
                if (Mathf.Abs(Vel.y) > 2.2f)
                {
                    Vel.y = -Vel.y * Restitution;
                    Vel.x *= Friction;
                    AngVel *= 0.55f;
                    if (LeaveBloodSmear) _gm.StampBlood(p, Vel.normalized, 4);
                }
                else
                {
                    Vel.y = 0f;
                    Vel.x = Mathf.MoveTowards(Vel.x, 0f, 9f * dt);
                    AngVel *= 0.75f;
                    if (LeaveBloodSmear && Mathf.Abs(Vel.x) > 0.8f && Random.value < 0.5f)
                        _gm.MakeRect("Smear", p.x - 0.16f, LevelDefinitions.FLOOR_Y - 0.01f, 0.32f, 0.06f, Palette.BloodDark, -2);
                    if (Mathf.Abs(Vel.x) < 0.18f && !KillsEnemies) Settled = true;
                }
            }
            transform.position = p;
        }
    }

    // Real pendulum swinging overhead lamp sweeping a dynamic volumetric light cone!
    public class PendulumLamp : MonoBehaviour
    {
        public float Angle;
        public float AngVel;
        public float Length = 1.3f;
        private LineRenderer _cord;
        private Transform _head;

        public void Init(Vector2 anchor, Color col, float startAngle)
        {
            transform.position = anchor;
            Angle = startAngle;
            _cord = gameObject.AddComponent<LineRenderer>();
            _cord.positionCount = 2; _cord.startWidth = 0.03f; _cord.endWidth = 0.03f;
            _cord.material = new Material(Shader.Find("Sprites/Default"));
            _cord.startColor = Palette.SlateEdge; _cord.endColor = Palette.SlateEdge;
            _cord.sortingOrder = -4;

            _head = new GameObject("LampHead").transform;
            _head.SetParent(transform, false);
            var bar = new GameObject("Fixture"); bar.transform.SetParent(_head, false);
            var bsr = bar.AddComponent<SpriteRenderer>(); bsr.sprite = RuntimeSprites.White; bsr.color = col; bsr.sortingOrder = -3;
            bar.transform.localScale = new Vector3(0.7f, 0.09f, 1f);

            var cone = new GameObject("Cone"); cone.transform.SetParent(_head, false);
            cone.transform.localPosition = new Vector3(0, -1.8f, 0);
            cone.transform.localScale = new Vector3(2.8f, 3.6f, 1f);
            var csr = cone.AddComponent<SpriteRenderer>(); csr.sprite = RuntimeSprites.SoftGlow;
            csr.color = Palette.WithAlpha(col, 0.16f); csr.sortingOrder = -6;
        }

        public void Impulse(float force) => AngVel += force;

        private void Update()
        {
            float dt = Time.deltaTime;
            float alpha = -14.0f * Mathf.Sin(Angle) - 1.55f * AngVel;
            AngVel += alpha * dt;
            Angle = Mathf.Clamp(Angle + AngVel * dt, -0.75f, 0.75f);
            Vector3 bob = new Vector3(Mathf.Sin(Angle) * Length, -Mathf.Cos(Angle) * Length, 0);
            _cord.SetPosition(0, transform.position);
            _cord.SetPosition(1, transform.position + bob);
            _head.localPosition = bob;
            _head.localRotation = Quaternion.Euler(0, 0, Angle * Mathf.Rad2Deg);
        }
    }

    // Razor-thin Katana ZERO screen-cleave flash line + expanding shockwave ring!
    public class FlashFX : MonoBehaviour
    {
        public float Life = 0.18f;
        public float Expand;
        private float _max;
        private SpriteRenderer _sr;
        private void Start() { _max = Life; _sr = GetComponent<SpriteRenderer>(); }
        private void Update()
        {
            Life -= Time.unscaledDeltaTime;
            float t = Mathf.Clamp01(Life / _max);
            if (Expand > 0f) transform.localScale += Vector3.one * (Expand * Time.unscaledDeltaTime);
            if (_sr != null) { Color c = _sr.color; c.a = t; _sr.color = c; }
            if (Life <= 0f) Destroy(gameObject);
        }
    }
}
