// REDSHIFT // Interactive World Props: Solid Blocks, Doors, Glass, Lasers, Barrels, Throwables, Bullets & FX
using UnityEngine;

namespace Redshift
{
    public class SolidBlock { public Rect rect; public bool oneWay; public GameObject go; }
    public class DoorProp { public Rect rect; public GameObject go; public SpriteRenderer sr; public bool broken; }
    public class GlassPane { public Rect rect; public GameObject go; public bool broken; }
    public class LaserTripwire { public LaserDef def; public Rect rect; public GameObject go; public SpriteRenderer sr; public bool active; }
    public class ExplosiveBarrel { public Vector2 pos; public GameObject go; public bool alive = true; }
    public class ThrowableItem { public string type; public Vector2 pos; public GameObject go; public bool taken; }

    public class SimpleParticle : MonoBehaviour
    {
        public Vector2 vel;
        public float life = 0.4f;
        private float _max;
        private SpriteRenderer _sr;
        private void Start() { _max = life; _sr = GetComponent<SpriteRenderer>(); }
        private void Update()
        {
            vel.y -= 9.8f * Time.deltaTime;
            transform.position += (Vector3)(vel * Time.deltaTime);
            life -= Time.deltaTime;
            if (_sr != null) { Color c = _sr.color; c.a = Mathf.Clamp01(life / _max); _sr.color = c; }
            if (life <= 0f) Destroy(gameObject);
        }
    }

    public class FloatingLabel : MonoBehaviour
    {
        private float _life = 0.8f;
        private TextMesh _tm;
        private void Start() { _tm = GetComponent<TextMesh>(); }
        private void Update()
        {
            transform.position += Vector3.up * (1.1f * Time.unscaledDeltaTime);
            _life -= Time.unscaledDeltaTime;
            if (_tm != null) { Color c = _tm.color; c.a = Mathf.Clamp01(_life * 1.8f); _tm.color = c; }
            if (_life <= 0f) Destroy(gameObject);
        }
    }

    public class Bullet2D : MonoBehaviour
    {
        public Vector2 Vel;
        public bool Deflected;
        public int OwnerId;
        private float _life = 2.6f;
        private GameManager _gm;
        private SpriteRenderer _sr;

        public void Init(Vector2 vel, Color color, int ownerId, bool deflected, GameManager gm)
        {
            Vel = vel; OwnerId = ownerId; Deflected = deflected; _gm = gm;
            _sr = gameObject.AddComponent<SpriteRenderer>();
            _sr.sprite = RuntimeSprites.White;
            _sr.color = color;
            _sr.sortingOrder = 12;
            transform.localScale = deflected ? new Vector3(0.45f, 0.11f, 1f) : new Vector3(0.28f, 0.08f, 1f);
            transform.rotation = Quaternion.Euler(0, 0, Mathf.Atan2(vel.y, vel.x) * Mathf.Rad2Deg);
        }

        public void Deflect(Vector2 dir, float speed)
        {
            Deflected = true;
            OwnerId = -1;
            Vel = dir.normalized * speed;
            _sr.color = Palette.RimCyan;
            transform.localScale = new Vector3(0.55f, 0.12f, 1f);
            transform.rotation = Quaternion.Euler(0, 0, Mathf.Atan2(Vel.y, Vel.x) * Mathf.Rad2Deg);
        }

        private void Update()
        {
            if (_gm == null || _gm.State != GameState.Playing) return;
            Vector2 p = transform.position;
            p += Vel * Time.deltaTime;
            transform.position = p;
            _life -= Time.deltaTime;
            if (_life <= 0f || p.x < 0f || p.x > 16f || p.y < 0f || p.y > 9f) { DestroySelf(); return; }

            // Shatter glass
            foreach (var g in _gm.GlassPanes)
            {
                if (!g.broken && g.rect.Contains(p))
                {
                    g.broken = true; g.go.SetActive(false);
                    DarksynthAudio.Instance?.PlaySfx("glass");
                    _gm.SpawnParticles(p, Palette.FreezerBlue, 14, 6f, 0.5f);
                    _gm.AlertNearby(p, 7f);
                }
            }
            // Detonate barrels
            foreach (var br in _gm.Barrels)
            {
                if (br.alive && Vector2.Distance(p, br.pos) < 0.45f)
                {
                    _gm.Player.ExplodeBarrel(br);
                    DestroySelf(); return;
                }
            }
            // Walls
            foreach (var s in _gm.Solids)
                if (!s.oneWay && s.rect.Contains(p)) { _gm.SpawnParticles(p, _sr.color, 4, 4f, 0.2f); DestroySelf(); return; }

            if (Deflected)
            {
                foreach (var e in _gm.Enemies)
                {
                    if (e != null && e.Alive && e.Bounds.Contains(p))
                    {
                        e.TakeHit(Vel.normalized, "DEFLECT");
                        DestroySelf(); return;
                    }
                }
            }
            else if (_gm.Player != null && !_gm.Player.IsRolling && _gm.Player.Bounds.Contains(p))
            {
                _gm.KillPlayer("BULLET");
                DestroySelf();
            }
        }

        private void DestroySelf() { _gm?.Bullets.Remove(this); Destroy(gameObject); }
    }

    public class ThrownProj2D : MonoBehaviour
    {
        public Vector2 Vel;
        private GameManager _gm;
        private float _life = 2.8f;

        public void Init(Vector2 vel, Color color, GameManager gm)
        {
            Vel = vel; _gm = gm;
            var sr = gameObject.AddComponent<SpriteRenderer>();
            sr.sprite = RuntimeSprites.White;
            sr.color = color;
            sr.sortingOrder = 12;
            transform.localScale = new Vector3(0.26f, 0.14f, 1f);
        }

        private void Update()
        {
            if (_gm == null || _gm.State != GameState.Playing) return;
            Vel.y -= 10f * Time.deltaTime;
            Vector2 p = (Vector2)transform.position + Vel * Time.deltaTime;
            transform.position = p;
            transform.Rotate(0, 0, 720f * Time.deltaTime);
            _life -= Time.deltaTime;
            foreach (var br in _gm.Barrels) if (br.alive && Vector2.Distance(p, br.pos) < 0.5f) { _gm.Player.ExplodeBarrel(br); Destroy(gameObject); return; }
            foreach (var e in _gm.Enemies) if (e != null && e.Alive && e.Bounds.Contains(p)) { _gm.StyleHits++; e.TakeHit(Vel.normalized, "THROW KO"); DarksynthAudio.Instance?.PlaySfx("glass"); Destroy(gameObject); return; }
            foreach (var s in _gm.Solids) if (!s.oneWay && s.rect.Contains(p)) { _gm.SpawnParticles(p, Palette.SodiumAmber, 8, 5f, 0.3f); DarksynthAudio.Instance?.PlaySfx("glass"); Destroy(gameObject); return; }
            if (_life <= 0f) Destroy(gameObject);
        }
    }
}
